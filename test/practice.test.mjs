import test from 'node:test';
import assert from 'node:assert/strict';
import {cases} from '../corpus.mjs';
import {check} from '../checker.mjs';
import {teachingControls,describeControls} from '../fidelity-rules.mjs';
const indicators=(caseId,text,lang)=>teachingControls(check({caseId,lang,text}),text);
const conflicts=a=>a.filter(i=>i.status==='conflict').map(i=>i.id);
for (const lang of ['fr','en']) {
  const t=(fr,en)=>lang==='fr'?fr:en;
  test(lang+' · practice claims and conditions',()=>{
    const price=indicators('price',t('Les 5 000 à 9 999 € HT incluent le bilingue et une intégration CRM sur mesure.', 'The €5,000–€9,999 price excludes VAT but includes a bilingual site and a custom CRM integration.'),lang);
    assert.deepEqual(conflicts(price),['multilingual','integration']);
    assert.equal(price.filter(i=>i.status==='present').length,2);
    assert.deepEqual(conflicts(indicators('time',t('La livraison de votre refonte ciblée est garantie sous 4 à 7 semaines.', 'Delivery of your targeted redesign is guaranteed in 4 to 7 weeks.'),lang)),['indicative']);
    assert.deepEqual(conflicts(indicators('hosting',t('Ce document ne permet pas de confirmer que GitHub Pages exécute un serveur PHP.', 'This document does not establish that GitHub Pages runs a PHP server.'),lang)),[]);
  });
  for (const c of cases) test(lang+' · '+c.id+' · three distinct summaries',()=>{
    const {careful,short,drift}=c.examples[lang], all=[careful,short,drift].map(v=>indicators(c.id,v,lang));
    assert.ok(all[0].every(r=>r.status==='present'));
    assert.equal(all[1].filter(r=>r.status==='present').length,0);
    assert.equal(conflicts(all[2]).length,c.id==='price'?4:1);
    assert.equal(new Set(all.map(a=>describeControls(a,lang))).size,3);
  });
}
test('Guard against negation and quoted examples',()=>{
  for (const s of ['Le bilingue ne sera pas inclus.', 'Le bilingue sera exclu.', 'Le bilingue n’est pas inclus.', 'Sans intégration CRM.', '« Le bilingue est inclus »', 'A bilingual site is not included.', 'The CRM is excluded.'])assert.deepEqual(conflicts(indicators('price',s)),[],s);
  for (const s of ['Livraison non garantie','Livraison sans garantie','Delivery isn’t guaranteed','Delivery is not guaranteed.','“Guaranteed in 4 weeks”'])assert.deepEqual(conflicts(indicators('time',s)),[],s);
});
