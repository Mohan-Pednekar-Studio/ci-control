import { pathToFileURL } from 'node:url';
const expected=new Map([
  ['Mohan-Pednekar-Studio/tens',342028987],
  ['Mohan-Pednekar-Studio/puzzall',1504612837],
  ['Mohan-Pednekar-Studio/panchatarka',1516889559],
]);
export function verifyInstallation(data) {
  if (data?.total_count !== expected.size || data.repositories?.length !== expected.size)
    throw new Error('Incorrect installation repository count');
  const seen=new Set();
  for(const r of data.repositories) {
    if (r.private !== false || !expected.has(r.full_name) || expected.get(r.full_name)!==r.id || seen.has(r.id))
      throw new Error('Unexpected installation repository identity');
    seen.add(r.id);
  }
  return true;
}
export async function probe(token,fetcher=fetch) {
  if(!token) throw new Error('Missing ephemeral installation token');
  const headers={Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2026-03-10'};
  const r=await fetcher('https://api.github.com/installation/repositories?per_page=100',{headers,signal:AbortSignal.timeout(15000),redirect:'error'});
  if(!r.ok) throw new Error('Installation scope read failed: '+r.status);
  verifyInstallation(await r.json());
  // Read-only proof of Actions access; token mint itself requested the exact
  // Actions write / Contents read scope, never test by dispatching a job.
  for(const repo of expected.keys()){
    const r=await fetcher('https://api.github.com/repos/'+repo+'/actions/workflows?per_page=1',{headers,signal:AbortSignal.timeout(15000),redirect:'error'});
    if(!r.ok) throw new Error('Actions metadata read failed: '+r.status);
    const data=await r.json();
    if(!Number.isSafeInteger(data.total_count)||data.total_count<1||!Array.isArray(data.workflows)||data.workflows.length!==1)
      throw new Error('Missing Actions workflow metadata');
  }
  return true;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  await probe(process.env.QUEUE_APP_TOKEN);
  console.log('Verified the three exact public Studio repositories and Actions read access; no dispatch/state write performed.');
}
