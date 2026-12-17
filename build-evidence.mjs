// Static bilingual evidence pages. Never edit experiment records.
import { readFileSync, writeFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { conditions } from './attached/corpus.mjs';
import { compare } from './anthropic/summarize.mjs';
const read = file=>JSON.parse(readFileSync(file,'utf8'));
const a=read('attached/results.json'), b=read('anthropic/results.json');
const stats=compare(a,b);
assert.deepEqual(JSON.parse(JSON.stringify(stats)),read('anthropic/summary.json'));
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const base='https://edikkaweb.github.io/citation-fidelity-lab/';
const repo='https://github.com/edikkaweb/citation-fidelity-lab';
const models=['GPT-6 Astra','Claude Sonnet 5.5'];
for(const en of [false,true]) {
    const t=(fr,english)=>en?english:fr;
    const lang=t('fr','en');
    const lab='https://www.edikka.com/'+t('bibliotheque/fidelite-des-citations','en/library/citation-fidelity');
    const title=t('Fidélité des citations IA · Les preuves du labo Edikka','AI citation fidelity · Edikka lab evidence');
    const intro=t('Recalculez la comparaison de 106 paires de réponses, retrouvez les 19 divergences et vérifiez les données sans appel à une IA.', 'Reproduce the comparison of 106 pairs of answers, inspect all 19 disagreements and verify the data without calling an AI.');
    const table=[
        [t('Citations exactes / citations produites','Verbatim quotes / quotes produced'),v=>(v.declared_available-v.non_exact_quotes)+' / '+v.declared_available],
        [t('Dont une phrase citée pour une condition absente','Of which a sentence was cited for a missing condition'),v=>v.association_mismatches+' / '+v.declared_available],
        [t('Absences bien signalées','Missing conditions correctly flagged'),v=>v.correct_unavailable+' / '+v.absent_opportunities],
        [t('Absences signalées à tort / conditions présentes','Incorrectly reported missing / supplied conditions'),v=>v.false_unavailable+' / '+v.available_opportunities]
    ].map(([label,format])=>`<tr><th scope="row">${label}</th>${Object.values(stats.paired).map(v=>`<td>${format(v.totals)}</td>`).join('')}</tr>`).join('\n');
    const topics={price:t('Prix','Price'),time:t('Délai','Timing'),hosting:t('Hébergement','Hosting')};
    const variants={distributed:t('Dispersées','Distributed'),grouped:t('Groupées','Grouped'),attached:t('Rattachées','Attached')};
    const rows=stats.disagreements.map((d,i)=>{
        const id=d.reference_run_id,key=d.condition_id;
        const left=a.runs.find(r=>r.run_id===id),right=b.runs.find(r=>r.reference_run_id===id);
        const evidence=[left,right].map((r,j)=>{
            const item=r.parsed_output.conditions[key];
            const words=item.availability==='available'?item.sentence_id+' · <q lang="'+r.language+'">'+esc(item.quote)+'</q>':t('Déclarée absente','Reported missing');
            return `<p><b>${models[j]}</b> · ${words}</p>`;
        }).join('');
        const prompt=left.sentences.map(s=>`<p><b>${s.sentence_id}</b> · ${esc(s.text)}</p>`).join('');
        const url='https://www.edikka.com/'+(left.language==='fr'?'bibliotheque/fidelite-des-citations':'en/library/citation-fidelity');
        return `<details name="record" id="${id}-${key}">
<summary>${String(i+1).padStart(2,'0')} · ${topics[left.case_id]} · ${left.language.toUpperCase()} · ${variants[left.variant]} · ${left.mode==='full'?t('Texte complet','Full text'):t('Extrait','Excerpt')} · ${t('Essai','Run')} ${left.repetition} · ${key}</summary>
<div><p><strong>${key} · ${esc(conditions[left.case_id].find(c=>c[0]===key)[en?2:1])}</strong></p>${evidence}<h3>${t('Phrases fournies aux deux modèles','Sentences supplied to both models')}</h3>
<div lang="${left.language}">${prompt}</div><p><code>${id}</code></p>
${['attached','anthropic'].map((series,j)=>`<a hreflang="${left.language}" href="${url}?case=${left.case_id}&amp;series=${series}&amp;run=${left.repetition}&amp;variant=${left.variant}#cf-${left.mode}">${t('Réponse de','Answer from')} ${models[j]} · ${left.language.toUpperCase()}</a>`).join('')}</div></details>`;
    }).join('\n');
    const docs=[
        ['attached/results.json','GPT-6 Astra · 108 '+t('essais','runs')+' (JSON)'],
        ['anthropic/results.json','Claude Sonnet 5.5 · 108 '+t('essais','runs')+' (JSON)'],
        ['anthropic/summary.json',t('Synthèse et identifiants des paires','Summary and pair identifiers')+' (JSON)'],
        ['anthropic/PROTOCOL.md',t('Protocole en anglais avec résumé français','Replication protocol')+' (Markdown)'],
        ['anthropic/CONTINUATION.md',t('Reprise après interruption (anglais)','Resuming the interrupted run')+' (Markdown)'],
        ['anthropic/REPORT.md',t('Rapport bilingue','Bilingual report')+' (Markdown)'],
        [repo+'/blob/main/verify-evidence.mjs',t('Code du contrôle local','Local verification code')],
        [repo+'/blob/main/fidelity-rules.mjs',t('Règles pédagogiques 0.2.0 du labo Edikka','Edikka practice rules 0.2.0')],
        [repo,t('Dépôt complet sur GitHub','Full repository on GitHub')],
        ['LICENSE',t('Licences et attribution','Licences and attribution')]
    ].map(([url,label])=>`<li><a href="${url}">${label}</a></li>`).join('\n');
    const file=en?'index-en.html':'index.html';
    const html=`<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none'">
<title>${title}</title><meta name="description" content="${intro}">
<link rel="canonical" href="${base}${en?file:''}"><link rel="alternate" hreflang="fr" href="${base}"><link rel="alternate" hreflang="en" href="${base}index-en.html">
<link rel="icon" type="image/svg+xml" href="favicon.svg"><link rel="stylesheet" href="evidence.css">${en?'':'<script type="module" src="edition.mjs"></script>'}</head>
<body><header><div class="wrap"><nav aria-label="${t('Langue','Language')}"><b>Edikka · ${t('Dossier de preuves','Evidence archive')}</b><a lang="${t('en','fr')}" hreflang="${t('en','fr')}" href="${t('index-en.html','./')}">${t('English','Français')}</a></nav>
<div class="hero" id="lab"><div><small>${t('Fidélité des citations · 8 et 9 octobre 2026','Citation fidelity · 8–9 October 2026')}</small>
<h1>${t('Les mots sont exacts. Que prouvent-ils ?', 'The words match. What do they prove?')}</h1></div>
<div><p>${intro}</p><a class="go" href="${lab}#cf-play">${t('Faire l’exercice sur Edikka','Try the exercise on Edikka')}</a></div></div></div></header>
<main class="wrap"><section><div><small>01 / ${t('Mesure','Measurement')}</small><h2>${t('106 paires complètes','106 complete pairs')}</h2></div>
<div><p>${t('Chaque modèle a produit 107 réponses complètes sur 108. Deux appels ont échoué sur des entrées différentes, le prix en français pour GPT-6 Astra et l’hébergement en français pour Claude Sonnet 5.5. Les 106 autres ont reçu les mêmes questions et les mêmes phrases dans les deux séries.', 'Each model produced 107 complete answers out of 108. Two calls failed on different inputs, the French price case for GPT-6 Astra and the French hosting case for Claude Sonnet 5.5. The remaining 106 pairs used identical questions and sentences.')}</p>
<table><caption>${t('Quatre conditions par entrée · FR et EN réunis','Four conditions per input · French and English combined')}</caption><thead><tr><th scope="col">${t('Indicateur','Measure')}</th><th scope="col">GPT-6 Astra</th><th scope="col">Claude Sonnet 5.5</th></tr></thead><tbody>${table}</tbody></table>
<p>${t('Par modèle, 341 conditions sont présentes et 83 absentes. Le nombre de citations dépend du nombre de conditions déclarées présentes. Une phrase voisine peut parler du même sujet. Un écart au codage ne suffit pas à établir une hallucination.', 'Across the 424 conditions checked for each model, 341 were present in the supplied text and 83 were missing. Quote counts depend on the number of conditions reported present. A neighbouring sentence may cover the same topic. A coding mismatch alone does not establish a hallucination.')}</p></div></section>
<section id="records"><div><small>02 / ${t('Pièces originales','Original records')}</small><h2>${t('Les 19 divergences','All 19 disagreements')}</h2></div>
<div><p>${t('Pour chaque condition F1 à F4, les modèles devaient indiquer si elle figurait dans les phrases fournies. Voici les déclarations qui diffèrent. Les extraits restent dans leur langue d’origine.', 'For each condition F1 to F4, the models had to say whether it appeared in the supplied sentences. These are the declarations that differ. Excerpts retain their original language.')}</p>
<p>${t('Sur les 83 absences, 71 sont signalées par les deux modèles et 2 par aucun. Les 10 restantes expliquent 7 divergences pour GPT-6 Astra et 3 pour Claude Sonnet 5.5. Avec les 9 divergences sur les conditions présentes, on obtient 19 écarts.', 'Of 83 missing conditions, 71 were flagged by both models and 2 by neither. The remaining 10 account for 7 misses by GPT-6 Astra alone and 3 by Claude Sonnet 5.5 alone. Adding 9 disagreements on supplied conditions gives 19.')}</p>
${rows}</div></section>
<section id="method"><div><small>03 / ${t('Reproduction','Reproduction')}</small><h2>${t('Vérifier hors ligne','Verify offline')}</h2></div>
<div><p>${t('Téléchargez le dépôt. À sa racine, avec Node.js 22 ou plus récent, lancez ces commandes. Aucune clé ni installation de dépendances nécessaire.', 'Download the repository. From its root, run these commands with Node.js 22 or later. No API key or dependency installation is needed.')}</p>
<pre><code>node verify-evidence.mjs
npm test</code></pre>
<p>${t('La première commande contrôle 61 références SHA-256 et recalcule la synthèse. Elle ne relance aucun modèle. Les modèles ont dû justifier leurs réponses sur trois sujets. Ces résultats ne donnent ni score global de fidélité ni classement.', 'The first command checks 61 SHA-256 references and recomputes the summary. It never calls a model. The models were asked to justify their answers on three topics. These results provide neither an overall fidelity score nor a ranking.')}</p>
<ul>${docs}</ul>
<p>${t('Code sous licence MIT. Corpus et exemples écrits par Edikka sous CC BY 4.0. Les sources tierces conservent leurs droits.', 'MIT code. Corpus and examples written by Edikka under CC BY 4.0. Third-party sources retain their rights.')}</p></div></section></main>
<footer><div class="wrap"><b>Edikka · Citation Fidelity Lab 0.6</b><a href="${lab}#workbench">${t('Comparer mes textes sur Edikka','Compare my texts on Edikka')}</a></div></footer></body></html>
`;
    if (process.argv.includes('--check')) assert.equal(readFileSync(file,'utf8')===html,true,file+' is stale');
    else writeFileSync(file,html);
}
