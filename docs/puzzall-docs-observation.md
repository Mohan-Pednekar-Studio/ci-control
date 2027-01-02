# Dormant Puzzall documentation observation (#5)

This is a source and signed-receipt **shadow evidence** adapter, not an
automatic skip rule. It has no caller in any workflow or running controller;
it cannot dispatch, grant, modify state, fabricate a receipt, change the
signed source, promote, or declare archive equivalence. See
[orchestrator #5](https://github.com/Mohan-Pednekar-Studio/ci-orchestrator/issues/5)
and the separate [archive-input attestation proposal](https://github.com/mohanpednekar/.github/issues/44).

## Exact reviewed source

Within Puzzall protected `f7425c303729d3f74e49a489f796b63535141a46`,
we audited only these three regular-file paths:

- `README.md`
- `docs/puzzle-difficulty-matrix.md`
- `docs/watch-puzzle-support.md`

An exact checkout search for the file names in iOS, PuzzallKit, web,
solo-web, tools and GitHub workflows found no native reference to these
three files (mentions of the separate `site/README.md` are not matches).
The native XcodeGen specifications source explicit iOS directories, assets,
a small shared package and release-features.json. The package's resources
list is packs.json, store.json and gamecenter.json. The exact archived caller
uses the reviewed shared iOS workflow at
`8a960685e20ec20358dff07f82a9f45440fea5e9`, which generates the iOS project
in its declared directory, not these root documentation files. This is a
source-closure observation, not proof about mutable provider configuration,
toolchain, dependency resolution or all possible future build inputs.
No glob such as `docs/**`, `*.md`, or any other product paths is allowed.

The ten exact source anchors (caller, exact CI gates, native XcodeGen
specifications, engine package/lock, product catalogue, feature manifest,
app identity) must match the reviewed blob and mode in **both** trees. Any
future anchor change, even if equal at both ends, requires a newly reviewed
contract; do not silently update anchors to whatever HEAD reports.

## Correct cumulative baseline

The active scheduler already has a Pancha-only, conservative observed-head
filter. Its immutable current controller source is
`44d97c70d265361d8777d3a5ec769bdf1d21ad29`; this new Puzzall adapter does
not reference or change it. The evidence begins at the canonical Puzzall
last actual signed Dev state record, requiring a successful exact run,
acquired Xcode 27 archive and Linux distribution, a current unexpired
receipt ID/digest matching that state, and latest exact green CI/CodeQL
for protected main. The cumulative exact trees and complete forward compare
must show **all** net changed paths are among the three reviewed files. A
documentation-only tip cannot erase unsigned gameplay changes from the
comparison. Unknown/incomplete/stale/changed evidence or any immutable
active grant returns no observation. Check the current state and main
again before returning; an observation is bounded, not atomic authority.

Real historical source witness: the actual previously signed
`a4c2b238e8fdd733f4bfda925e0ac3f40fe90a19` to the then-admitted gameplay
`f7425c303729d3f74e49a489f796b63535141a46` reconstructed both Git tree
hashes (`12575880abc100dbbe76c321d58aa7eb683d3e5b` and
`c9f388091273d30c7e6b6d3275ca256f25255f5e`, 787 leaves each), independently
found all 20 changed paths including native gameplay, and returned null
through the reviewed toolkit source proof. This is a real negative source
witness, not a test of the live controller's decisions.

## Verification

The per-product adapter receives trusted read-only evidence functions from
ci-toolkit's exact reviewed source
`9a1ee0a4e46e48741f3271457f3afff8d86356b3`. Do not pass untrusted caller
code or metadata as proof. It does not fetch/load a moving dependency or
connect to GitHub itself. In a separate immutable checkout of ci-toolkit
at that commit, run (no credentials required):

```sh
CI_TOOLKIT_DEV_EVIDENCE_DIR=/path/to/ci-toolkit/actions/dev-evidence \
  node --test scripts/puzzall-docs-observation.test.mjs
```

Tests verify the reviewed Git blob SHA of both toolkit modules before
import, then use real tree reconstruction and the full neutral exact-gate
and baseline proof logic on deterministic provider-shape witnesses. They
cover positive documentation-only source observation, pending gameplay
ancestor and incomplete comparison, unknown/nonregular paths, stale
anchors, no active/failed/receiptless/cross-alias state, wrong or expired
receipt, missing exact CI and main/state drift. Without the separate
reviewed toolkit checkout, the integration tests explicitly skip; basic
contract and absent-dependency tests still run. No production dependency or
workflow is added in this PR.

**Future activation is separate.** Before using any observation to avoid a
native archive, verify actual receipt bytes, authenticated linked
archive-produced and fresh prospective runtime/dependency/configuration
observations via toolkit's separate advisory modules, and independently
review exact source anchors, provider identity, final admission and state
transition. Missing or unobservable runtime/configuration must retain
normal archive eligibility. Preserve the signed receipt, scheduled Nightly,
manual/RC/recovery rules, failed-gameplay retries and all active grants.
No live policy, workflow, queue registry, app access, pin or configuration
change is included.
