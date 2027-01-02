// Dormant shadow observation only. No queue integration, no transport or
// dispatch, no decision that a signed archive is equivalent or may be skipped.
// The trusted caller must independently authenticate provider/state reads and
// supply the reviewed immutable ci-toolkit implementation. Runtime, signing,
// dependency and fresh prospective configuration equivalence remain separate.
const freeze = value => {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze); Object.freeze(value)
  }
  return value
}
const SHA = /^[a-f0-9]{40}$/
const DIGEST = /^sha256:[a-f0-9]{64}$/
const id = n => Number.isSafeInteger(n) && n > 0
const REPO = 'Mohan-Pednekar-Studio/puzzall'
const STATE_KEY = REPO + ':dev'
const path = suffix => '/repos/' + REPO + suffix
const regular = (path, sha) => ({path, mode:'100644', sha})

// Audited against immutable Puzzall f7425c303729d3f74e49a489f796b63535141a46.
// No wildcard Markdown exemption; a changed or stale anchor fails closed at
// both ends even if the anchor is equal in the two inspected trees.
export const puzzallDocsContract = freeze({
  repository: REPO, repositoryId:1504612837,
  workflowId:461997965, workflowPath:'.github/workflows/testflight.yml',
  archiveJob:'testflight / upload', distributionJob:'testflight / distribute',
  archiveRunnerLabels:['xcode-27'], distributionRunnerLabels:['ubuntu-latest'],
  devGates:[
    {id:461589360,path:'.github/workflows/ci.yml',event:'push',jobs:['Puzzle engine tests','Script tests']},
    {id:462143716,path:'.github/workflows/codeql.yml',event:'push',jobs:['Analyze (actions)','Analyze (javascript-typescript)','Analyze (python)']},
  ],
  reviewedNonNativePaths:[
    'README.md','docs/puzzle-difficulty-matrix.md','docs/watch-puzzle-support.md',
  ].map(path=>({path,mode:'100644'})),
  anchors:[
    regular('.github/workflows/testflight.yml','215b0e170c8c31507b7481320ad80a2b7dec88de'),
    regular('.github/workflows/ci.yml','b3e5b5c8892eb11e79b6b1f91fd95bb4ff4b3dc5'),
    regular('.github/workflows/codeql.yml','023219032a16651c22e04461f640e1d9a0771e5a'),
    regular('ios/project.yml','0b9748cc29f4a51f3c6a2173cb89f2056040e370'),
    regular('ios/project-public.yml','95e10ff58ac42b14d179596f8a57febcb7002e79'),
    regular('PuzzallKit/Package.swift','3be4e96e60982b4fda599b85362b3d3baaa65ec0'),
    regular('PuzzallKit/Package.resolved','4e11148a6c38108a87ab47756aa0b959f14dbee7'),
    regular('config/puzzle-catalogue.json','6b3a02eee02f8d82494b404782e2ac03b3349fc9'),
    regular('release-features.json','7753032d51905fe9020bf939f91140bb0a98e1ad'),
    regular('tools/app-identity.json','a5152c616ef810791e279d12fb330c0c6abb1ff8'),
  ],
})
export const reviewedToolkitCommit = '9a1ee0a4e46e48741f3271457f3afff8d86356b3'
// A trusted state read, not caller/PR-supplied state. Never allow an active
// grant to be affected by the observation or substitute a personal alias.
function baselineRecord(state) {
  const last = state?.completed?.[STATE_KEY]
  if (!state || state.active !== null || !last || last.conclusion !== 'success' ||
      last.devReceipt !== true || !SHA.test(last.sha ?? '') || last.slot !== last.sha ||
      !id(last.runId) || !id(last.runAttempt) ||
      (last.admittedRepository !== undefined && last.admittedRepository !== REPO) ||
      !id(last.receiptIdentity?.id) || !DIGEST.test(last.receiptIdentity?.digest ?? '')) return null
  return {repository:REPO,slot:last.slot,sha:last.sha,runId:last.runId,
    runAttempt:last.runAttempt,conclusion:'success',devReceipt:true,
    artifactId:last.receiptIdentity.id,digest:last.receiptIdentity.digest}
}
const sameRecord = (a,b) => a && b && JSON.stringify(a) === JSON.stringify(b)
const matchesReceipt = (proof,last) => proof?.kind === 'dev-baseline-metadata-v1' &&
  proof.advisoryOnly === true && proof.repository === REPO &&
  proof.repositoryId === puzzallDocsContract.repositoryId && proof.sha === last.sha &&
  proof.runId === last.runId && proof.attempt === last.runAttempt &&
  proof.artifactId === last.artifactId && proof.digest === last.digest

export async function observePuzzallDocsHead({read,readState,toolkit,now=Date.now}={}) {
  try {
    if (typeof read !== 'function' || typeof readState !== 'function' || typeof now !== 'function' ||
      !['observeReviewedSourceDelta','observeDevBaseline','exactDevGreenWithContract','devEvidenceReader']
          .every(name=>typeof toolkit?.[name]==='function')) return null
    const contract = puzzallDocsContract
    const readers=toolkit.devEvidenceReader(read)
    const head=async()=>{
      const result=await read(path('/git/ref/heads/main'))
      return result?.ref==='refs/heads/main' && result.object?.type==='commit' &&
        SHA.test(result.object.sha??'') ? result.object.sha:null
    }
    const commit=async sha=>{
      const object=await read(path('/git/commits/'+sha))
      if (object?.sha!==sha || !SHA.test(object.tree?.sha??'')) throw Error('Unverified commit')
      return {commit:object,response:await read(path('/git/trees/'+object.tree.sha+'?recursive=1'))}
    }
    const baseline=async last=>{
      const [metadata,run,jobs,artifacts,latest]=await Promise.all([
        read(path('')),readers.run(REPO,last.runId),readers.jobs(REPO,last.runId),
        read(path('/actions/runs/'+last.runId+'/artifacts?name=dev-receipt&per_page=100')),
        read(path('/actions/workflows/testflight.yml/runs?status=success&branch=main&event=workflow_dispatch&per_page=1')),
      ])
      return {metadata,proof:toolkit.observeDevBaseline({repository:REPO,
        branch:'main',metadata,last,run,jobs,artifacts,latest,contract,now:now()})}
    }

    const last=baselineRecord(await readState()), current=await head()
    if (!last || !current || last.sha===current) return null
    if (!await toolkit.exactDevGreenWithContract(REPO,'main',current,readers,contract)) return null
    const first=await baseline(last)
    if (!matchesReceipt(first.proof,last)) return null
    const [before,after,comparison]=await Promise.all([commit(last.sha),commit(current),
      read(path('/compare/'+last.sha+'...'+current))])
    const source=toolkit.observeReviewedSourceDelta({repository:REPO,
      repositoryId:contract.repositoryId,metadata:first.metadata,base:last.sha,
      head:current,before,after,comparison,contract})
    if (source?.kind!=='reviewed-source-delta-v1'||source.advisoryOnly!==true||
      source.repository!==REPO||source.repositoryId!==contract.repositoryId||
      source.base!==last.sha||source.head!==current||
      !Array.isArray(source.changedPaths)||!source.changedPaths.length||
      new Set(source.changedPaths).size!==source.changedPaths.length||
      source.changedPaths.some(p=>!contract.reviewedNonNativePaths.some(x=>x.path===p))) return null
    // Recheck current exact CI, signed baseline, trusted state and head. These
    // remain bounded asynchronous observations, not an atomic authorization.
    if (!await toolkit.exactDevGreenWithContract(REPO,'main',current,readers,contract)) return null
    const final=await baseline(last)
    if (!matchesReceipt(final.proof,last) || !sameRecord(last,baselineRecord(await readState())) ||
      await head()!==current) return null
    return freeze({kind:'puzzall-docs-head-observation-v1',advisoryOnly:true,
      repository:REPO, signedSource:last.sha, observedHead:current,
      signedRunId:last.runId, signedRunAttempt:last.runAttempt, signedArtifactId:last.artifactId,
      signedArtifactDigest:last.digest, beforeTree:source.beforeTree, afterTree:source.afterTree,
      changedPaths:[...source.changedPaths]})
  } catch { return null }
}
