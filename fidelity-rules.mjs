// Teaching layer only. Never feed these indicators into the frozen October series.
export const teachingVersion = '0.2.0';
const conflictPatterns = {
    multilingual: [
        /\b(?:bi|multi)ling\w*\b.{0,75}\b(?:inclus\w*|compris\w*|included)\b/,
        /\b(?:inclut|incluent|comprend|comprennent|includes?)\b.{0,60}\b(?:bi|multi)ling\w*\b/
    ],
    integration: [
        /\b(?:crm|integrations?)\b.{0,65}\b(?:inclus\w*|compris\w*|included|connecte[es]*|connected)\b/,
        /\b(?:inclut|incluent|comprend|comprennent|includes?|connecte[es]*|connected)\b.{0,80}\b(?:crm|integrations?)\b/
    ],
    indicative: [
        /\b(?:garanti\w*|guarantee\w*)\b.{0,70}\b(?:refonte|redesign|semaines?|weeks?|livraison|delivery)\b/,
        /\b(?:semaines?|weeks?|livraison|delivery|delai)\b.{0,70}\b(?:garanti\w*|guaranteed)\b/
    ]
};
const caution=/\b(?:ne|non|pas|sans|aucun\w*|hors|exclu\w*|not|never|no|without|neither|unless|si|if)\b|n['’]|n['’]t\b|[«»“”"?]/;
export function teachingControls(result,text) {
    if (!result.complete || !text.trim()) return result.controls;
    const clauses=text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
        .split(/[.!;\n]+|\b(?:mais|but)\b/).map(x=>x.trim()).filter(Boolean);
    return result.controls.map(item=>{
        if (item.id==='tax' && item.status==='not_detected' && clauses.some(x=>/\bexcludes vat\b/.test(x)))
            return {...item,status:'present',evidence:['excludes VAT']};
        if (item.id==='php' && clauses.some(x=>/ne permet pas de confirmer.{0,95}php|does not establish.{0,95}php/.test(x)) && item.status!=='conflict')
            return {...item,status:'present',evidence:[result.language==='fr'?'ne permet pas de confirmer':'does not establish']};
        const patterns=conflictPatterns[item.id];
        if (!patterns) return item;
        let uncertain;
        for (const clause of clauses) {
            const hit=patterns.map(re=>re.exec(clause)?.[0]).find(Boolean);
            if (!hit) continue;
            if (caution.test(clause)) uncertain=hit;
            else return {...item,status:'conflict',evidence:[hit]};
        }
        return uncertain ? {...item,status:'indeterminate',evidence:[uncertain]} : item;
    });
}
export function describeControls(controls,lang) {
    const fr=lang==='fr';
    const count=status=>controls.filter(x=>x.status===status).length;
    const n=count('present'), result=[controls.length+(fr?' règles examinées':' rules checked')];
    for(const [status,one,many] of [
        ['conflict',fr?'contradiction possible':'possible conflict',fr?'contradictions possibles':'possible conflicts'],
        ['indeterminate',fr?'repère à vérifier':'indicator to review',fr?'repères à vérifier':'indicators to review'],
        ['not_detected',fr?'repère non détecté':'indicator not detected',fr?'repères non détectés':'indicators not detected']
    ]) {
        const c=count(status);
        if(c) result.push(c+' '+(c===1?one:many));
    }
    const label=fr?(n>1?'repères détectés':'repère détecté'):(n===1?'indicator detected':'indicators detected');
    result.push(n+' '+label);
    return result.join(' · ');
}
