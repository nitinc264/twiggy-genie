// npm run audit: feasibility of all intents against the original dataset (no database needed).
import{readFileSync}from'node:fs';import{feasibility}from'./catalogue.ts';
const j=(f:string)=>JSON.parse(readFileSync(`data/${f}.json`,'utf8'));const[intents,dishes,rests]=[j('intents'),j('dishes'),j('restaurants')];
const names=new Set(rests.map((r:any)=>r.name.toLowerCase()));
for(const it of intents){const f=feasibility(it,dishes,rests);const miss=[...it.text.matchAll(/from ([A-Z][\w']*(?: [A-Z][\w']*)*(?: \d+)?)/g)].map((m:any)=>m[1]).filter((n:string)=>!names.has(n.toLowerCase()));
 console.log(String(it.id).padStart(2),f.status.padEnd(22),`kw=${f.keywords.join('+')||'-'} in-city=${f.matches} eligible=${f.eligible.length} elsewhere=[${f.elsewhere}]`,miss.length?`MISSING_RESTAURANT=${miss}`:'')}
