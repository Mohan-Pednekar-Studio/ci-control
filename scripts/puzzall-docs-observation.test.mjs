import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {observePuzzallDocsHead,puzzallDocsContract as contract,reviewedToolkitCommit} from './puzzall-docs-observation.mjs'

const REPO=contract.repository, ID=contract.repositoryId, BASE='a'.repeat(40), HEAD='b'.repeat(40)
const GAME='PuzzallKit/Sources/PuzzallKit/GameSession.swift'
const DOCS=contract.reviewedNonNativePaths.map(x=>x.path)
const NOW=Date.UTC(2027,0,2,11), BASE_RUN=90, DIGEST='sha256:'+'9'.repeat(64)
const meta={id:ID,full_name:REPO,private:false}
const blob=(data)=>createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex')

// Optional explicit local path; never obtain moving code via network or allow
// a fake positive fixture. Integration cases execute the exact reviewed
// toolkit module bytes. Ordinary repository tests without this separate
// checkout still verify the dormant contract and missing-dependency guard.
const dir=process.env.CI_TOOLKIT_DEV_EVIDENCE_DIR
let toolkit
if(dir){
  const files={'source-delta.mjs':'02413afa624ef145f102e70b58967a6a9607a58b',
    'evidence.mjs':'b3d1fbeafecbe465fdb58a19e73188e845527e37'}
  toolkit={}
  for(const [name,sha] of Object.entries(files)){
    const path=resolve(dir,name)
    assert.equal(blob(await readFile(path)),sha,'reviewed toolkit Git blob')
    Object.assign(toolkit,await import(pathToFileURL(path)))
  }
}
const integration={skip:!toolkit&&'set CI_TOOLKIT_DEV_EVIDENCE_DIR to the exact reviewed toolkit files (no network)'}

test('only exact Puzzall regular documentation paths and reviewed native anchors',()=>{
  assert.deepEqual(DOCS,['README.md','docs/puzzle-difficulty-matrix.md','docs/watch-puzzle-support.md'])
  assert.equal(REPO,'Mohan-Pednekar-Studio/puzzall')
  assert.equal(ID,1504612837)
  assert.equal(reviewedToolkitCommit,'9a1ee0a4e46e48741f3271457f3afff8d86356b3')
  assert.ok(Object.isFrozen(contract)&&Object.isFrozen(contract.anchors)&&Object.isFrozen(contract.anchors[0]))
  assert.ok(contract.reviewedNonNativePaths.every(x=>x.mode==='100644'))
  assert.ok(contract.anchors.some(x=>x.path==='PuzzallKit/Package.resolved'))
})
test('missing trusted dependency or read is never an observation',async()=>{
  assert.equal(await observePuzzallDocsHead(),null)
  assert.equal(await observePuzzallDocsHead({read:async()=>{throw Error('not accessed')},readState:async()=>({}),toolkit:{}}),null)
})

const initialFiles=Object.fromEntries([
  ...contract.anchors.map(a=>[a.path,a.sha]),
  ...DOCS.map((p,i)=>[p,String(i+1).repeat(40)]),[GAME,'f'.repeat(40)]
])
function tree(commit,files){
  const children=new Map([['',[]]])
  for(const [path,value] of Object.entries(files)){
    const parts=path.split('/')
    for(let n=1;n<parts.length;n++){
      const p=parts.slice(0,n).join('/')
      if(!children.has(p)){
        children.set(p,[])
        children.get(parts.slice(0,n-1).join('/')).push({path:p,type:'tree',mode:'040000'})
      }
    }
    children.get(parts.slice(0,-1).join('/')).push({path,type:'blob',
      mode:typeof value==='string'?'100644':value.mode,sha:typeof value==='string'?value:value.sha})
  }
  const nodes=[]
  const hash=p=>{
    const rows=children.get(p)
    for(const row of rows)if(row.type==='tree')row.sha=hash(row.path)
    const leaf=row=>row.path.split('/').at(-1)+(row.type==='tree'?'/':'')
    rows.sort((a,b)=>Buffer.compare(Buffer.from(leaf(a)),Buffer.from(leaf(b))))
    const bytes=Buffer.concat(rows.flatMap(row=>[Buffer.from((row.type==='tree'?'40000':row.mode)+' '+row.path.split('/').at(-1)+'\0'),Buffer.from(row.sha,'hex')]))
    nodes.push(...rows)
    return createHash('sha1').update('tree '+bytes.length+'\0').update(bytes).digest('hex')
  }
  const sha=hash('')
  return {commit:{sha:commit,tree:{sha}},response:{sha,truncated:false,tree:nodes}}
}
function fixture(){
  const oldFiles={...initialFiles}, newFiles={...oldFiles,...Object.fromEntries(DOCS.map((p,i)=>[p,String(i+4).repeat(40)]))}
  const state={active:null,completed:{[REPO+':dev']:{slot:BASE,sha:BASE,runId:BASE_RUN,runAttempt:1,
    conclusion:'success',devReceipt:true,receiptIdentity:{id:900,digest:DIGEST}}}}
  const baseRun={id:BASE_RUN,workflow_id:contract.workflowId,path:contract.workflowPath,
    head_sha:BASE,head_branch:'main',run_attempt:1,event:'workflow_dispatch',repository:meta,head_repository:meta,
    status:'completed',conclusion:'success',display_title:'macq:grant'}
  const common={run_id:BASE_RUN,head_sha:BASE,head_branch:'main',run_attempt:1,status:'completed',conclusion:'success'}
  const baseJobs=[{...common,id:901,name:contract.archiveJob,runner_name:'mac',labels:['xcode-27']},
    {...common,id:902,name:contract.distributionJob,runner_name:'ubuntu',labels:['ubuntu-latest']}]
  const artifacts={total_count:1,artifacts:[{id:900,name:'dev-receipt',digest:DIGEST,expired:false,
    expires_at:new Date(NOW+60000).toISOString(),workflow_run:{id:BASE_RUN,head_sha:BASE,head_branch:'main',
      repository_id:ID,head_repository_id:ID}}]}
  const latest={total_count:1,workflow_runs:[{...baseRun}]}
  const gateRuns=contract.devGates.map((g,i)=>({id:100+i,workflow_id:g.id,path:g.path,event:g.event,head_sha:HEAD,
    head_branch:'main',repository:meta,head_repository:meta,run_attempt:1,created_at:new Date(NOW-60000).toISOString(),
    status:'completed',conclusion:'success'}))
  const gateJobs=contract.devGates.map((g,i)=>g.jobs.map((name,j)=>({id:200+i*10+j,name,run_id:100+i,head_sha:HEAD,
    head_branch:'main',run_attempt:1,status:'completed',conclusion:'success',labels:['ubuntu-latest']})))
  const compare={status:'ahead',base_commit:{sha:BASE},merge_base_commit:{sha:BASE},behind_by:0,ahead_by:2,total_commits:2,
    commits:[{sha:'e'.repeat(40)},{sha:HEAD}],files:DOCS.map(filename=>({filename,status:'modified'}))}
  const f={oldFiles,newFiles,state,baseRun,baseJobs,artifacts,latest,gateRuns,gateJobs,compare,head:HEAD,reads:0,
    headReads:0,stateReads:0,finalHead:HEAD,finalState:null,truncated:false}
  const page=(list,key)=>({total_count:list.length,[key]:list})
  f.read=async input=>{
    f.reads++
    const url=new URL(input,'https://github.invalid')
    const p=url.pathname.replace('/repos/'+REPO,'')
    if(p==='')return meta
    if(p==='/git/ref/heads/main'){
      f.headReads++
      return {ref:'refs/heads/main',object:{type:'commit',sha:f.headReads===1?f.head:f.finalHead}}
    }
    const before=()=>tree(BASE,f.oldFiles),after=()=>tree(HEAD,f.newFiles)
    if(p==='/git/commits/'+BASE)return before().commit
    if(p==='/git/commits/'+HEAD)return after().commit
    if(p==='/git/trees/'+before().commit.tree.sha)return {...before().response,truncated:f.truncated}
    if(p==='/git/trees/'+after().commit.tree.sha)return {...after().response,truncated:f.truncated}
    if(p==='/compare/'+BASE+'...'+HEAD)return f.compare
    if(p==='/actions/runs')return page(f.gateRuns,'workflow_runs')
    if(p==='/actions/runs/'+BASE_RUN)return f.baseRun
    if(p==='/actions/runs/'+BASE_RUN+'/jobs')return page(f.baseJobs,'jobs')
    if(p==='/actions/runs/'+BASE_RUN+'/artifacts')return f.artifacts
    if(p==='/actions/workflows/testflight.yml/runs')return f.latest
    for(const [i,g] of f.gateRuns.entries()){
      if(p==='/actions/runs/'+g.id)return g
      if(p==='/actions/runs/'+g.id+'/jobs')return page(f.gateJobs[i],'jobs')
    }
    throw Error('unexpected fixture read: '+input)
  }
  f.readState=async()=>{f.stateReads++;return f.stateReads===1?f.state:(f.finalState??f.state)}
  f.observe=()=>observePuzzallDocsHead({read:f.read,readState:f.readState,toolkit,now:()=>NOW})
  return f
}
test('complete cumulative reviewed documents yield advisory old-signed-to-current observation only',integration,async()=>{
  const f=fixture(),original=structuredClone(f.state),r=await f.observe()
  assert.equal(r?.kind,'puzzall-docs-head-observation-v1')
  assert.equal(r.advisoryOnly,true)
  assert.equal(r.signedSource,BASE);assert.equal(r.observedHead,HEAD)
  assert.equal(r.signedArtifactId,900);assert.deepEqual(r.changedPaths,[...DOCS].sort())
  for(const key of ['skip','eligible','receipt','dispatch','equivalent'])assert.ok(!(key in r))
  assert.equal(f.stateReads,2);assert.equal(f.headReads,2)
  assert.deepEqual(f.state,original)
})
test('docs-tip must not hide pending gameplay ancestor, even with compare omitting it',integration,async()=>{
  for(const include of [true,false]){
    const f=fixture();f.newFiles[GAME]='8'.repeat(40)
    if(include)f.compare.files.push({filename:GAME,status:'modified'})
    assert.equal(await f.observe(),null)
  }
})
test('unknown docs, executable, symlink, stale equal anchors and incomplete trees all fail closed',integration,async()=>{
  for(const mutate of [
    f=>{f.newFiles['docs/other.md']='7'.repeat(40);f.compare.files.push({filename:'docs/other.md',status:'added'})},
    f=>{f.newFiles[DOCS[0]]={sha:'7'.repeat(40),mode:'100755'}},
    f=>{f.newFiles[DOCS[0]]={sha:'7'.repeat(40),mode:'120000'}},
    f=>{const p=contract.anchors[0].path;f.oldFiles[p]=f.newFiles[p]='7'.repeat(40)},
    f=>{const p='PuzzallKit/Package.resolved';f.newFiles[p]='7'.repeat(40);f.compare.files.push({filename:p,status:'modified'})},
    f=>{f.truncated=true},f=>{f.compare.merge_base_commit.sha='c'.repeat(40)},
    f=>{f.compare.files.pop()},f=>{f.compare.commits.pop()},
  ]){const f=fixture();mutate(f);assert.equal(await f.observe(),null)}
})
test('no first/failed/receiptless or active state, no cross-product or personal state',integration,async()=>{
  for(const mutate of [
    f=>delete f.state.completed[REPO+':dev'],
    f=>{f.state.completed[REPO+':dev'].conclusion='failure'},
    f=>{f.state.completed[REPO+':dev'].devReceipt=false},
    f=>{f.state.active={repository:REPO,sha:BASE}},
    f=>{delete f.state.active},f=>{f.state.active=undefined},
    f=>{f.state.active={repository:'Mohan-Pednekar-Studio/panchatarka',sha:BASE}},
    f=>{f.state.completed['mohanpednekar/puzzall:dev']=f.state.completed[REPO+':dev'];delete f.state.completed[REPO+':dev']},
    f=>{f.state.completed['Mohan-Pednekar-Studio/panchatarka:dev']=f.state.completed[REPO+':dev'];delete f.state.completed[REPO+':dev']},
  ]){const f=fixture();mutate(f);assert.equal(await f.observe(),null)}
})
test('latest exact real signed receipt and green CI required, stale proof or current head drift rejected',integration,async()=>{
  for(const mutate of [
    f=>{f.latest.workflow_runs[0].id=91},f=>{f.baseJobs[0].labels=['ubuntu-latest']},
    f=>{f.artifacts.artifacts[0].expired=true},
    f=>{f.artifacts.artifacts[0].expires_at=new Date(NOW-1).toISOString()},
    f=>{f.artifacts.artifacts[0].digest='sha256:'+'8'.repeat(64)},
    f=>{f.state.completed[REPO+':dev'].runAttempt=2},
    f=>{f.gateRuns[0].conclusion='failure'},
    f=>{f.gateRuns.pop()},
    f=>{f.gateJobs[0].pop()},
    f=>{f.gateRuns[0].head_sha='c'.repeat(40)},
    f=>{f.finalHead='c'.repeat(40)},
    f=>{f.finalState=structuredClone(f.state);f.finalState.active={repository:REPO,sha:BASE}},
    f=>{f.finalState=structuredClone(f.state);delete f.finalState.active},
    f=>{f.finalState=structuredClone(f.state);f.finalState.active=undefined},
    f=>{f.finalState=structuredClone(f.state);f.finalState.completed[REPO+':dev'].receiptIdentity.id=999},
  ]){const f=fixture();mutate(f);assert.equal(await f.observe(),null)}
})
