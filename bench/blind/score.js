// Scores the rules on the blind set, exact text only. Prints totals only. usage: [SET=blind2] node bench/blind/score.js [repo dir with other rules]
const path=require('path');const R=path.resolve(process.argv[2]||path.join(__dirname,'../..'))+'/';const S=require(R+'engine.js'),ctx=S.context(require(R+'data.js'));const {fields,vote}=require(R+'read/extract.js');
const {wilson}=require('../heldout/metrics.js');
const set=JSON.parse(require('fs').readFileSync(path.join(__dirname,'..',process.env.SET||'blind','set.json')));
const read=t=>{const f=fields(t.split(/\s+/).map(w=>({text:w,confidence:99,box:[0,0,1,1]})));return {...vote([f,f]),others:[f.text]}};
const n=(a,b)=>{const w=wilson(a,b);return `${a}/${b} = ${(100*w.p).toFixed(1)}% (${(100*w.lo).toFixed(1)} to ${(100*w.hi).toFixed(1)})`};
const plain=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ');
let v={genuine:{},forged:{}},right=0,dr=0,dw=0;
for(const d of set){const r=read(d.text),g=S.checkScan(r,ctx);v[d.label][g.verdict]=(v[d.label][g.verdict]||0)+1;
 if(r.date&&r.date.sure)(r.date.value===d.date?dr++:dw++);
 if(d.label==='forged'&&(g.verdict==='Hold'||g.verdict==='Review')){const q=plain(d.errors[0].quote);if(g.findings.some(f=>f.evidence.some(e=>{const x=plain(e.quote);return x.length>2&&(q.includes(x)||x.includes(q))})))right++}}
const fl=x=>(x.Hold||0)+(x.Review||0);
console.log('forged ',JSON.stringify(v.forged));console.log('genuine',JSON.stringify(v.genuine));
console.log('caught',n(fl(v.forged),160));console.log('caught, evidence on the planted words',n(right,160));console.log('genuine wrongly held',n(v.genuine.Hold||0,160));console.log('genuine wrongly sent to review',n(v.genuine.Review||0,160));
console.log('not judged: forged',v.forged.Unread||0,'genuine',v.genuine.Unread||0,'| date right',dr,'wrong while sure',dw);
