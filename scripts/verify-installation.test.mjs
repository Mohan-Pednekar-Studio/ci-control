import test from 'node:test';
import assert from 'node:assert/strict';
import {verifyInstallation,probe} from './verify-installation.mjs';
const repositories=[
  {full_name:'Mohan-Pednekar-Studio/tens',id:342028987,private:false},
  {full_name:'Mohan-Pednekar-Studio/puzzall',id:1504612837,private:false},
  {full_name:'Mohan-Pednekar-Studio/panchatarka',id:1516889559,private:false},
];
const good={total_count:3,repositories};
test('verify exact set and stable IDs, reject widened/private/duplicate or renamed metadata',()=>{
  assert.equal(verifyInstallation(good),true);
  for(const bad of [{...good,total_count:4},{...good,repositories:repositories.slice(0,2)},
    {...good,repositories:[...repositories.slice(0,2),repositories[0]]},
    {...good,repositories:[...repositories.slice(0,2),{...repositories[2],id:1}]},
    {...good,repositories:[...repositories.slice(0,2),{...repositories[2],private:true}]},
    {...good,repositories:[...repositories.slice(0,2),{...repositories[2],full_name:'other/panchatarka'}]}])
    assert.throws(()=>verifyInstallation(bad));
});
test('only four fixed GET requests, fail closed on missing credentials or read outage',async()=>{
  const calls=[];
  const fetcher=async(url,init)=>{calls.push(url);assert.equal(init.method,undefined);assert.equal(init.redirect,'error');
    return {ok:true,json:async()=>url.includes('/installation/')?good:{total_count:1,workflows:[{}]}};};
  assert.equal(await probe('synthetic',fetcher),true);assert.equal(calls.length,4);
  await assert.rejects(probe('',fetcher),/Missing/);assert.equal(calls.length,4);
  await assert.rejects(probe('synthetic',async()=>({ok:false,status:403})),/403/);
});
