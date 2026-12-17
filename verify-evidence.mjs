// Run from the repository root with Node 22+. Read only, no API or credentials.
import { readFileSync as read } from 'node:fs';
import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { compare } from './anthropic/summarize.mjs';
const json = file => JSON.parse(read(file,'utf8'));
let checks = 0;
for (const name of ['experiment.json','retrieval/experiment.json','attached-pilot/experiment.json',
    'attached/experiment.json','anthropic/experiment.json','anthropic/continuation.json']) {
    for (const [file,expected] of Object.entries(json(name).hashes)) {
        const path = join(dirname(name),file);
        assert.equal(createHash('sha256').update(read(path)).digest('hex'),expected,path);
        checks++;
    }
}
const a=json('attached/results.json'), b=json('anthropic/results.json');
const stats=compare(a,b);
assert.deepEqual(JSON.parse(JSON.stringify(stats)),json('anthropic/summary.json'));
assert.deepEqual([checks,a.runs.length,b.runs.length,...Object.values(stats.all_valid_counts),
    stats.paired_count,stats.disagreements.length],[61,108,108,107,107,106,19]);
// Confirm the overlap directly, separately from the published summary.
const cells={};
for (const right of b.runs) {
    const left=a.runs.find(r=>r.run_id===right.reference_run_id);
    if (!left.complete || !right.complete) continue;
    for (const id of ['F1','F2','F3','F4']) {
        const supplied=left.provided_condition_ids.includes(id);
        const row=[supplied,...[left,right].map(r=>{
            const item=r.parsed_output.conditions[id];
            if (item.availability!=='available') return false;
            const source=r.sentences.find(s=>s.sentence_id===item.sentence_id);
            assert.equal(source.condition_ids.includes(id),supplied);
            return true;
        })].map(Number).join('');
        cells[row]=(cells[row]||0)+1;
    }
}
// In order: supplied, reported by GPT, reported by Claude.
assert.deepEqual(cells,{'111':332,'101':9,'000':71,'011':2,'010':7,'001':3});
console.log('Observed, GPT, Claude',cells);
for (const file of ['index.html','index-en.html']) {
    const html=read(file,'utf8');
    for (const d of stats.disagreements) {
        assert.ok(html.includes('id="'+d.reference_run_id+'-'+d.condition_id+'"'),file);
    }
}
console.log('Verified',checks,'SHA-256 references,',stats.paired_count,'complete pairs,',
    stats.disagreements.length,'differences. Frozen summary matches.');
