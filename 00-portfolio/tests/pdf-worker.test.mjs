import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import test from 'node:test';

// PDF.js contains packed control bytes in JavaScript literals. Text rewriting
// can leave valid JavaScript whose worker nevertheless fails during startup.
const pinnedWorkerSha256='cd10f3bdfa9bb5eb7632776675385f5948f4b09afe6b8b563b6199aa99d5da52';
test('public PDF.js 5.7.284 workers retain the exact upstream bytes',()=>{
 const folder=new URL('../projects/dev-stories-intranet/pdf/',import.meta.url);
 const workers=readdirSync(folder).filter(name=>/^pdf\.worker.*\.js$/.test(name));
 assert.ok(workers.includes('pdf.worker.js'));
 assert.ok(workers.includes('pdf.worker-5.7.284-'+pinnedWorkerSha256.slice(0,12)+'.js'));
 for(const name of workers)assert.equal(createHash('sha256').update(readFileSync(new URL(name,folder))).digest('hex'),pinnedWorkerSha256,name);
});
