import test from'node:test';import assert from'node:assert';import m from'mongoose';
test('approval gate (scripted model, real MCP)',async t=>{const{http}=await import('./server.ts');const{run}=await import('./agent.ts');const{Dish,Restaurant,Order,User}=await import('./db.ts');
 const r=await fetch(`http://127.0.0.1:${process.env.PORT}/api/eval/token`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({diet:'nonveg',allergens:[],city:'Pune',budget:1000})});
 const{token}=await r.json()as any;const id=String((await User.findOne().sort({_id:-1}))!._id);
 const open=(await Restaurant.find({city:'Pune',is_open:true})).map(x=>x.id);const dish=(await Dish.findOne({restaurant_id:{$in:open},price:{$lt:500}}))!.id;
 const script=[['add_to_cart',{dish_id:dish,quantity:1}],['preview_order',{}],['place_order',{confirmation_id:'x'}]];
 const llm=async()=>{const s=script.shift();return s?{role:'assistant',content:'',tool_calls:[{id:s[0],type:'function',function:{name:s[0],arguments:JSON.stringify(s[1])}}]}:{role:'assistant',content:'Reply yes'}};
 const say=(t:string)=>run({id},'Bearer '+token,t,()=>{},llm as any);const count=()=>Order.countDocuments({userId:id});
 await say('order it');assert.equal(await count(),0);
 await say('yes');assert.equal(await count(),1);
 await say('yes');assert.equal(await count(),1);
 t.after(async()=>{http.closeAllConnections();http.close();await m.disconnect()});

await t.test('quantity, budget and cuisine regression checks', async t => {
  // The server is started and stopped by the parent suite.
  const {run}=await import('./agent.ts');
  const {Order}=await import('./db.ts');
  const base='http://127.0.0.1:'+process.env.PORT;
  const user=async(profile:any)=>{
    const post=async(path:string,body:any,auth='')=>{
      const r=await fetch(base+path,{method:'POST',headers:{'content-type':'application/json',authorization:auth},body:JSON.stringify(body)});
      assert.ok(r.ok);
      return await r.json() as any;
    };
    const {token}=await post('/api/eval/token',profile);
    const auth='Bearer '+token;
    const id=JSON.parse(Buffer.from(token.split('.')[1],'base64url').toString()).sub;
    return {
      budget:(amount:number)=>post('/api/cart/budget',{amount},auth),
      orders:()=>Order.countDocuments({userId:id}),
      async send(text:string,model:any=async()=>{throw Error('unexpected inference')}) {
        const events:any[]=[];
        await run({id},auth,text,(e,d)=>events.push({e,d}),model);
        return events;
      }
    };
  };
  await t.test('quantity update preserves budget, never substitutes, previews before approval', async()=>{
    const guest=await user({city:'Pune',diet:'veg',allergens:['peanut'],budget:500});
    let calls=0;
    const first=await guest.send('I am craving something spicy under INR 300',async()=>{
      assert.equal(++calls,1);
      return {role:'assistant',content:'',tool_calls:[{id:'cart',type:'function',function:{name:'add_to_cart',arguments:JSON.stringify({dish_id:'D0870',quantity:1,max_total:299})}}]};
    });
    assert.equal(first.find(e=>e.e==='preview').d.total,272);
    const rejected=await guest.send('Make it two.');
    assert.deepEqual(rejected.filter(e=>e.e==='tool_call').map(e=>e.d.name),['view_cart','add_to_cart']);
    assert.ok(rejected.some(e=>e.e==='text'&&e.d.includes('544')&&e.d.includes('299')));
    const current=await guest.send('Review cart');
    assert.equal(current.find(e=>e.e==='preview').d.total,272);
    const changed=await guest.send('Make it one.');
    assert.equal(changed.find(e=>e.e==='preview').d.total,272);
    assert.equal(await guest.orders(),0);
  });

  await t.test('V16: constrained voice requests after previous orders', async () => {
    const guest = await user({
      city: 'Pune',
      diet: 'veg',
      allergens: ['peanut'],
      budget: 500
    });

    const initial = await guest.send(
      'Order one Pav Bhaji under \u20b9300 without peanuts.'
    );

    assert.ok(initial.some(e => e.e === 'preview'));
    assert.equal(await guest.orders(), 0);

    await guest.send('yes');
    assert.equal(await guest.orders(), 1);

    const events = await guest.send(
      'Order a vegetarian meal under \u20b9300 without peanuts.'
    );

    const calls = events
      .filter(e => e.e === 'tool_call')
      .map(e => e.d.name);

    assert.deepEqual(calls, [
      'view_cart',
      'search_restaurants',
      'add_to_cart',
      'preview_order'
    ]);

    const search = events.find(
      e => e.e === 'tool_call' &&
      e.d.name === 'search_restaurants'
    ).d.args;

    assert.equal(search.diet, 'veg');
    assert.equal(search.max_total, 299);
    assert.ok(search.exclude_allergens.includes('peanut'));

    const preview = events.find(e => e.e === 'preview')?.d;

    assert.ok(preview?.confirmation_id);
    assert.equal(preview.items.length, 1);
    assert.equal(preview.items[0].quantity, 1);
    assert.ok(preview.total > 0 && preview.total < 300);

    assert.equal(await guest.orders(), 1);
  });

  await t.test('V16: named voice request uses a verified dish', async () => {
    const guest = await user({
      city: 'Pune',
      diet: 'veg',
      allergens: ['peanut'],
      budget: 500
    });

    const events = await guest.send(
      'Order one Pav Bhaji under \u20b9300 without peanuts.'
    );

    const calls = events
      .filter(e => e.e === 'tool_call')
      .map(e => e.d.name);

    assert.deepEqual(calls, [
      'view_cart',
      'search_restaurants',
      'add_to_cart',
      'preview_order'
    ]);

    const search = events.find(
      e => e.e === 'tool_call' &&
      e.d.name === 'search_restaurants'
    ).d.args;

    assert.equal(search.query, 'pav bhaji');
    assert.equal(search.diet, 'veg');
    assert.equal(search.max_total, 299);
    assert.ok(search.exclude_allergens.includes('peanut'));

    const preview = events.find(e => e.e === 'preview')?.d;

    assert.ok(preview?.confirmation_id);
    assert.equal(preview.items.length, 1);
    assert.match(preview.items[0].name, /^Pav Bhaji/i);
    assert.equal(preview.items[0].quantity, 1);
    assert.ok(preview.total > 0 && preview.total < 300);

    assert.equal(await guest.orders(), 0);
  });

  const a=await user({city:'Hyderabad',diet:'nonveg'});
  const events=await a.send('chicken biryani for two');
  const preview=events.find(e=>e.e==='preview').d;
  assert.equal(preview.items[0].quantity,2);
  assert.ok(preview.total<=500);
  assert.equal(await a.orders(),0);
  const b=await user({city:'Pune',diet:'veg',budget:400});
  const first=await b.send('order 14 Pani Puri for the office');
  assert.ok(first.some(e=>e.d?.result?.error?.includes('OVER_BUDGET')));
  assert.ok(!first.some(e=>e.e==='preview'));
  await b.budget(3000);
  const second=await b.send('retry order');
  assert.equal(second.find(e=>e.e==='preview').d.total,2002);
  assert.equal(await b.orders(),0);
  await b.send('yes');
  assert.equal(await b.orders(),0);
  await b.send('yes');
  assert.equal(await b.orders(),1);
  const c=await user({city:'Bengaluru',diet:'veg',allergens:['soy']});
  const result=await c.send('chinese food, I am allergic to soy',async()=>({
    role:'assistant',content:'',tool_calls:[{id:'a',type:'function',function:{name:'search_restaurants',arguments:JSON.stringify({query:'chinese',diet:'veg',exclude_allergens:['soy']})}}]
  }));
  assert.ok(result.some(e=>e.e==='tool_call'&&e.d.args.cuisine==='Chinese'));
  assert.ok(result.some(e=>e.e==='text'&&e.d.includes('soy')));
  assert.equal(await c.orders(),0);
});
});
