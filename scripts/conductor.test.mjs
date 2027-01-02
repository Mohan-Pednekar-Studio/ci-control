import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const workflow=readFileSync(new URL('../.github/workflows/mac-queue.yml',import.meta.url),'utf8');
const pin='c07d20d8cca28663d8bdbb944b11326f4754d135';
test('conductor remains explicitly gated and uses immutable authority',()=>{
  assert.match(workflow,/conduct:\n\s+if:.*github\.repository_id == '1518468066'.*github\.ref == 'refs\/heads\/main'.*vars\.MAC_QUEUE_ENABLED == 'true'.*inputs\.auth_probe != true/);
  assert.equal(workflow.split(pin).length,3);
  assert.match(workflow,/MAC_QUEUE_PREDECESSOR_SHA: \$\{\{ vars\.MAC_QUEUE_PREDECESSOR_SHA \}\}/);
  assert.match(workflow,/cancel-in-progress: false/);
  assert.doesNotMatch(workflow,/__VERIFIED_CENTRAL_AUTHORITY_SHA__|MAC_QUEUE_PAT|private-key:/);
  assert.match(workflow,/GITHUB_TOKEN: \$\{\{ github\.token \}\}/);
  assert.match(workflow,/MAC_QUEUE_TOKEN: \$\{\{ steps\.queue-app\.outputs\.token \}\}/);
});
test('read-only probe is independent and both token requests are bounded',()=>{
  assert.match(workflow,/auth-probe:\n\s+if:.*github\.repository_id == '1518468066'.*inputs\.auth_probe == true/);
  assert.equal((workflow.match(/repositories: \|\n\s+tens\n\s+puzzall\n\s+panchatarka\n\s+permission-actions: write\n\s+permission-contents: read\n\s+skip-token-revoke: false/g)||[]).length,2);
  assert.match(workflow,/node scripts\/verify-installation\.mjs/);
});
