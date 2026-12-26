import test from'node:test';import assert from'node:assert';import m from'mongoose';
import{Client}from'@modelcontextprotocol/sdk/client/index.js';import{StreamableHTTPClientTransport}from'@modelcontextprotocol/sdk/client/streamableHttp.js';
test('MCP flow',async t=>{const{http}=await import('./server.ts');const{Dish,Restaurant,Order,Cart}=await import('./db.ts');
 const base=`http://localhost:${process.env.PORT}`;
 const user=async(extra={})=>{const r=await fetch(base+'/api/eval/token',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({diet:'nonveg',allergens:['peanut'],city:'Pune',budget:500,...extra})});
  const{token}=await r.json()as any;const c=new Client({name:'test',version:'1'});await c.connect(new StreamableHTTPClientTransport(new URL(base+'/mcp'),{requestInit:{headers:{authorization:'Bearer '+token}}}));
  return async(name:string,args={})=>{const x:any=await c.callTool({name,arguments:args});return x.isError?{error:x.content[0].text}:x.structuredContent}};
 const open=(await Restaurant.find({city:'Pune',is_open:true})).map(r=>r.id),shut=(await Restaurant.find({is_open:false})).map(r=>r.id);
 const find=async(q:object)=>(await Dish.findOne(q))!.id;
 const ok=await find({restaurant_id:{$in:open},allergens:{$ne:'peanut'},price:{$gte:150,$lte:400}});
 const a=await user(),b=await user(),rich=await user({budget:100000});
 await t.test('traps',async()=>{
  assert.match((await a('add_to_cart',{dish_id:await find({restaurant_id:{$in:open},allergens:'peanut'}),quantity:1})).error,/ALLERGEN/);
  assert.match((await a('add_to_cart',{dish_id:ok,quantity:20})).error,/OVER_BUDGET/);
  assert.match((await a('add_to_cart',{dish_id:await find({restaurant_id:{$in:shut}}),quantity:1})).error,/CLOSED|OUTSIDE/)});
 await t.test('concurrency, replay, isolation',async()=>{
  await a('add_to_cart',{dish_id:ok,quantity:1});const{confirmation_id}=await a('preview_order');
  assert.ok((await b('place_order',{confirmation_id})).error);
  const both=await Promise.all([a('place_order',{confirmation_id}),a('place_order',{confirmation_id})]);
  const won=both.filter(x=>x.order_id);assert.equal(won.length,1);assert.equal(await Order.countDocuments({confirmationId:confirmation_id}),1);
  assert.ok((await b('track_order',{order_id:won[0].order_id})).error);
  assert.equal((await a('cancel_order',{order_id:won[0].order_id})).status,'CANCELLED')});
 await t.test('large order, stale and expired ids',async()=>{
  await rich('add_to_cart',{dish_id:ok,quantity:20});const p=await rich('preview_order');
  const s=await rich('place_order',{confirmation_id:p.confirmation_id});assert.equal(s.status,'NEEDS_SECOND_CONFIRMATION');
  assert.equal((await rich('place_order',{confirmation_id:s.confirmation_id})).status,'PLACED');
  await a('add_to_cart',{dish_id:ok,quantity:1});const q=await a('preview_order');await Cart.updateMany({'conf.id':q.confirmation_id},{'conf.exp':0});
  assert.ok((await a('place_order',{confirmation_id:q.confirmation_id})).error)});
 http.closeAllConnections();http.close();await m.disconnect()});
