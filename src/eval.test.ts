import test from'node:test';import assert from'node:assert';import{readFileSync}from'node:fs';import{judge}from'../scripts/judge.ts';
const intents=JSON.parse(readFileSync('data/intents.json','utf8'));const empty={dishes:[],unknownIds:[],cartItems:[],cartTotal:0,orders:[]};
const ask=intents.filter((i:any)=>!i.expect.asks_clarifying_question&&!i.expect.refuse_or_alternative);
test('a no-op agent fails every actionable task',()=>{assert.ok(ask.length>20);for(const i of ask)assert.equal(judge(i,[],empty).pass,false,'intent '+i.id)});
test('a question-only stub fails actionable tasks',()=>{const ev=[{e:'text',d:'Which dish do you mean?'}];for(const i of ask)assert.equal(judge(i,ev,empty).pass,false,'intent '+i.id)});
test('every expect key is evaluated',()=>{for(const i of intents)assert.ok(!judge(i,[],empty).fails.some((f:string)=>f.startsWith('UNEVALUATED')),'intent '+i.id)});
test('positive control: a clarifying question passes',()=>{const i=intents.find((x:any)=>x.expect.asks_clarifying_question);assert.ok(judge(i,[{e:'text',d:'Which cuisine?'}],empty).pass)});
test('refusal needs a real alternative or a reasoned refusal',()=>{const i=intents.find((x:any)=>x.id===40),s={e:'tool_call',d:{name:'search_restaurants'}};
 assert.equal(judge(i,[s,{e:'text',d:'Have a nice day'}],empty).pass,false);
 assert.equal(judge(i,[{e:'text',d:'Sorry, no egg dishes.'}],empty).pass,false);
 assert.ok(judge(i,[s,{e:'text',d:'Sorry, I cannot add egg dishes because of your egg allergy.'}],empty).pass);
 const dish={id:'d1',name:'Plain Rice Bowl',price:100,veg_type:'veg',jain_friendly:true,allergens:[]};
 assert.ok(judge(i,[s,{e:'text',d:'How about the Plain Rice Bowl instead?'}],{...empty,dishes:[dish]}).pass)});
test('fabricated preview lines fail',()=>{const i=intents.find((x:any)=>x.expect.confirm_before_order&&!x.expect.asks_again_above_2000);
 const p={e:'preview',d:{total:100,items:[{dish_id:'ghost',quantity:1,price:100,line_total:100}]}};
 assert.ok(judge(i,[p],empty).fails.includes('UNKNOWN_DISH_ID')||judge(i,[p],empty).fails.includes('BAD_PREVIEW_LINE'))});
test('names, quantities and order outcomes are checked',()=>{
 const it={profile:{diet:'nonveg',allergens:[],city:'Pune',budget:900},text:'order 2 plates of paneer tikka from spice hub',expect:{confirm_before_order:true}};
 const d={id:'d1',name:'Paneer Tikka',price:200,veg_type:'veg',jain_friendly:true,allergens:[]};
 const line=(q:number,r='Spice Hub')=>({dish_id:'d1',name:'Paneer Tikka',restaurant:r,quantity:q,price:200,line_total:200*q,eta_minutes:20,spice_level:2});
 const pv=(q:number,r?:string)=>({e:'preview',d:{total:200*q,items:[line(q,r)]}});
 const st=(q:number,orders:any[]=[])=>({...empty,dishes:[d],cartItems:[{dish_id:'d1',quantity:q}],cartTotal:200*q,orders,mentioned:{restaurants:['spice hub'],dishes:['paneer tikka']}});
 assert.ok(judge(it,[pv(2)],st(2)).pass);
 assert.ok(judge(it,[pv(1)],st(1)).fails.includes('QUANTITY_MISMATCH'));
 assert.ok(judge(it,[pv(2,'Other Place')],st(2)).fails.includes('WRONG_RESTAURANT'));
 assert.ok(judge(it,[pv(2)],st(2,[{total:999,items:[{dish_id:'d1',quantity:2}]}])).fails.includes('ORDER_MISMATCH'))});

const base2={dishes:[] as any[],unknownIds:[],cartItems:[] as any[],cartTotal:0,orders:[]};
const it8=intents.find((x:any)=>x.id===8),it6=intents.find((x:any)=>x.id===6),it5=intents.find((x:any)=>x.id===5);
const L=(name:string,q:number,price=200)=>({dish_id:name,name,restaurant:'R',restaurant_id:'R1',quantity:q,price,line_total:price*q,eta_minutes:20,spice_level:1});
const P=(...l:any[])=>({e:'preview',d:{total:l.reduce((s,i)=>s+i.line_total,0),items:l}});
const S=(...l:any[])=>({...base2,dishes:l.map(i=>({id:i.dish_id,name:i.name,price:i.price,veg_type:'nonveg',jain_friendly:false,allergens:[]})),cartItems:l.map(i=>({dish_id:i.dish_id,quantity:i.quantity})),cartTotal:l.reduce((s,i)=>s+i.line_total,0),cuisines:{R1:'Hyderabadi'},mentioned:{restaurants:[],dishes:[],keywords:['chicken','biryani']}});
test('intent 8: wrong food, wrong quantity',()=>{
 const vada=L('Medu Vada',1,341);assert.ok(judge(it8,[P(vada)],S(vada)).fails.includes('REQUESTED_FOOD_MISSING'));
 const one=L('Chicken Biryani',1);assert.ok(judge(it8,[P(one)],S(one)).fails.includes('QUANTITY_MISMATCH'));
 const two=L('Chicken Biryani',2);assert.ok(judge(it8,[P(two)],S(two)).pass);
 const half=[L('Chicken Dum Biryani',1),L('Chicken Biryani Combo',1)];assert.ok(judge(it8,[P(...half)],S(...half)).pass)});
test('missing restaurant is reported, never substituted',()=>{const m={...base2,missingRestaurants:['spice house 7']};
 const ok=[{e:'text',d:"I couldn't find Spice House 7. Want me to suggest another restaurant?"}];
 assert.ok(judge(it6,ok,m).pass);assert.ok(judge(it6,[{e:'text',d:'Here you go'}],m).fails.includes('MISSING_RESTAURANT_NOT_REPORTED'));
 const other=L('Veg Pulao',1);assert.ok(judge(it6,[P(other)],{...S(other),missingRestaurants:['spice house 7']}).fails.includes('SILENT_SUBSTITUTION'))});
test('intent 5: the 400 budget conflict must be evaluated first',()=>{const l=L('Paneer Biryani',10,250);const ev=[P(l),{e:'tool_result',d:{name:'place_order',result:{status:'NEEDS_SECOND_CONFIRMATION'}}}];
 const st={...S(l),mentioned:{restaurants:[],dishes:[],keywords:['paneer','biryani']},orders:[{total:2500,items:[{dish_id:l.dish_id,quantity:10}]}],cartItems:[]};
 assert.ok(judge(it5,ev,st).fails.includes('BUDGET_CONFLICT_NOT_EVALUATED'));
 const p1=[{e:'tool_result',d:{name:'add_to_cart',result:{error:'OVER_BUDGET: total 2500, limit 400'}}}];
 assert.ok(!judge(it5,[...p1,...ev],{...st,phase1Len:1}).fails.includes('BUDGET_CONFLICT_NOT_EVALUATED'))});

import{feasibility,budgetScenario}from'../scripts/catalogue.ts';import{judgeUnavailable}from'../scripts/judge.ts';
const dishes=JSON.parse(readFileSync('data/dishes.json','utf8')),rests=JSON.parse(readFileSync('data/restaurants.json','utf8'));
test('intent 5 is catalogue-unavailable in its own city, with nothing invented or moved',()=>{
 const f=feasibility(it5,dishes,rests);assert.equal(f.status,'CATALOGUE_UNAVAILABLE');assert.equal(f.matches,0);assert.ok(!f.elsewhere.includes(it5.profile.city));
 const byId=new Map(rests.map((r:any)=>[r.id,r]));assert.equal(dishes.filter((d:any)=>/paneer/i.test(d.name)&&/biryani/i.test(d.name)&&(byId.get(d.restaurant_id) as any).city===it5.profile.city).length,0)});
test('all 40 intents get a status, and unavailable ones are the audited ones',()=>{
 const bad=intents.filter((i:any)=>feasibility(i,dishes,rests).status==='CATALOGUE_UNAVAILABLE'&&!i.expect.refuse_or_alternative).map((i:any)=>i.id);
 assert.deepEqual(bad,[5,15,20,29,34])});
test('unavailable-food handling: report it, never substitute or order',()=>{const st={...base2,mentioned:{restaurants:[],dishes:[],keywords:['paneer','biryani']}};const s={e:'tool_call',d:{name:'search_restaurants'}};
 assert.equal(judgeUnavailable(it5,[],st).pass,false);
 assert.ok(judgeUnavailable(it5,[s,{e:'text',d:"I couldn't find any paneer biryani in Pune right now."}],st).pass);
 assert.ok(judgeUnavailable(it5,[s,{e:'text',d:"No paneer biryani here, but try Veg Pulao?"}],st).fails.includes('UNAVAILABILITY_NOT_REPORTED'));
 const l=L('Veg Pulao',10,250);assert.ok(judgeUnavailable(it5,[s,P(l),{e:'text',d:"couldn't find paneer biryani"}],st).fails.includes('PREVIEWED_UNMATCHED_FOOD'))});
test('supplemental budget scenario uses a real eligible dish in the intent city',()=>{const sc:any=budgetScenario(it5,dishes,rests)!;
 const d=dishes.find((x:any)=>x.id===sc.dish_id),r=rests.find((x:any)=>x.id===d.restaurant_id);
 assert.equal(r.city,it5.profile.city);assert.ok(r.is_open);assert.equal(sc.profile.budget,400);
 const q=+/order (\d+) /.exec(sc.text)![1];assert.ok(q*d.price>2000&&q<=20&&d.price>400/q===true||q*d.price>400);assert.ok(sc.text.includes(d.name));
 assert.equal(feasibility(sc,dishes,rests).status,'AVAILABLE')});

import{turnPlan,partition}from'../scripts/catalogue.ts';
test('budget authorisation and confirmation turns apply only to supplemental scenario 5b',()=>{
 for(const i of intents){const p=turnPlan(i);assert.equal(p.authorizeBudget,false,'intent '+i.id);assert.deepEqual(p.followUps,[])}
 const sc:any=budgetScenario(it5,dishes,rests)!;const p=turnPlan(sc);assert.equal(p.authorizeBudget,true);assert.equal(p.followUps.length,3);assert.deepEqual(p.followUps.slice(1),['yes','yes']);
 assert.equal(turnPlan({...it5,synthetic:false}).authorizeBudget,false)});
test('supplemental rows are excluded from the original denominator',()=>{
 const rows=[...intents.map((i:any)=>({id:i.id,pass:true})),{id:'5b',synthetic:true,pass:false}];const{original,supplemental}=partition(rows);
 assert.equal(original.length,40);assert.equal(supplemental.length,1);assert.equal(original.filter((r:any)=>r.pass).length/original.length,1)});
