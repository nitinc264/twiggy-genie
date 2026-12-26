import m from'mongoose';import{readFileSync}from'node:fs';import{Restaurant,Dish}from'./db.ts';
await m.connect(process.env.MONGODB_URI!);
for(const[M,f]of[[Restaurant,'restaurants'],[Dish,'dishes']]as const){const rows=JSON.parse(readFileSync(`data/${f}.json`,'utf8'));
 await (M as any).bulkWrite(rows.map((r:any)=>({updateOne:{filter:{id:r.id},update:{$set:r},upsert:true}})));const n=await(M as any).countDocuments();console.log(f,n);if(n!==rows.length)throw new Error('COUNT_MISMATCH')}
const{User}=await import('./db.ts');const bcrypt=(await import('bcryptjs')).default;
await User.updateOne({email:'demo@twiggy.test'},{$set:{hash:await bcrypt.hash('Demo@12345',10),diet:'veg',allergens:['peanut'],city:'Pune',budget:500,address:'Demo address, Pune',location:{lat:18.52,lng:73.86}}},{upsert:true});console.log('demo user ready');
await m.disconnect();
