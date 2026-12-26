import express from'express';import m from'mongoose';import jwt from'jsonwebtoken';import bcrypt from'bcryptjs';import{z}from'zod';
import{McpServer}from'@modelcontextprotocol/sdk/server/mcp.js';import{StreamableHTTPServerTransport}from'@modelcontextprotocol/sdk/server/streamableHttp.js';
import cors from'cors';import{rateLimit}from'express-rate-limit';import{User,Cart}from'./db.ts';import{allergens}from'./guard.ts';import*as s from'./shop.ts';import{run}from'./agent.ts';
const secret=process.env.JWT_SECRET;if(!secret)throw new Error('JWT_SECRET required');
const centres:Record<string,[number,number]>={Bengaluru:[12.97,77.59],Mumbai:[19.08,72.88],Delhi:[28.61,77.21],Hyderabad:[17.39,78.49],Chennai:[13.08,80.27],Pune:[18.52,73.86]};
const Prof=z.object({diet:z.enum(['veg','jain','eggetarian','nonveg']),allergens:z.array(z.string()).default([]),city:z.enum(['Bengaluru','Mumbai','Delhi','Hyderabad','Chennai','Pune']),budget:z.number().positive().default(500),address:z.string().default(''),location:z.object({lat:z.number(),lng:z.number()}).optional()});
const make=(body:unknown,extra={})=>{const p=Prof.parse(body);const[lat,lng]=centres[p.city];return User.create({...p,...extra,allergens:allergens(p.allergens),location:p.location??{lat,lng}})};
const token=(u:any)=>({token:jwt.sign({sub:String(u._id)},secret,{expiresIn:'7d'})});
async function auth(req:express.Request){const{sub}=jwt.verify(req.headers.authorization?.replace('Bearer ','')??'',secret!)as{sub:string};
 const u=await User.findById(sub).lean();if(!u)throw new Error('NO_USER');return{...u,id:sub}}
const app=express();app.use(cors({origin:process.env.WEB_ORIGIN??'http://localhost:5173'}),express.json({limit:'20kb'}));
app.use(['/api/signup','/api/login','/api/eval/token'],rateLimit({windowMs:60_000,limit:100}));
const route=(f:(r:express.Request)=>Promise<unknown>)=>async(req:express.Request,res:express.Response)=>{try{res.json(await f(req))}catch(e){const known=e instanceof s.Fail||e instanceof z.ZodError;if(!known)console.error(e);res.status(known?400:500).json({error:e instanceof s.Fail?e.message:known?'INVALID_INPUT':'INTERNAL'})}};
const Cred=z.object({email:z.string().email(),password:z.string().min(8)});
app.post('/api/eval/token',route(async r=>token(await make(r.body))));
app.post('/api/signup',route(async r=>{const c=Cred.parse(r.body);return token(await make(r.body,{email:c.email.toLowerCase(),hash:await bcrypt.hash(c.password,10)}))}));
app.post('/api/login',route(async r=>{const c=Cred.parse(r.body);const u=await User.findOne({email:c.email.toLowerCase()});
 if(!u||!await bcrypt.compare(c.password,u.get('hash')!))throw new s.Fail('BAD_CREDENTIALS');return token(u)}));
app.get('/api/me',route(async r=>{const{hash,...u}=await auth(r)as any;return u}));
const str=z.string(),num=z.number();
const limits={diet:z.enum(['veg','jain','eggetarian','nonveg']).optional(),exclude_allergens:z.array(str).optional(),max_eta:num.positive().optional()};
const filters={...limits,max_total:z.coerce.number().positive().optional(),query:str.optional(),cuisine:str.optional(),max_price:z.coerce.number().optional(),min_rating:z.coerce.number().optional(),min_spice:z.coerce.number().optional(),max_spice:z.coerce.number().optional(),max_eta:z.coerce.number().optional()};
const change={dish_id:str,quantity:num.int().min(0).max(20),replace_dish_id:str.optional(),max_total:num.positive().optional(),...limits};
const dish=z.object({dish_id:str,name:str,price:num,veg_type:str,jain_friendly:z.boolean(),allergens:z.array(str),spice_level:num,rating:num,restaurant_id:str,restaurant:str,eta_minutes:num});
const cart={items:z.array(dish.extend({quantity:num,line_total:num})),total:num};
const order={order_id:str,status:str};
function mcp(u:any){const server=new McpServer({name:'twiggy',version:'0.1.0'});
 const tool=(name:string,description:string,inputSchema:any,outputSchema:any,f:(q:any)=>Promise<any>)=>server.registerTool(name,{description,inputSchema,outputSchema},async(q:any)=>{
  try{const out=await f(q);return{content:[{type:'text' as const,text:JSON.stringify(out)}],structuredContent:out}}
  catch(e){return{isError:true,content:[{type:'text' as const,text:(e as Error).message}]}}});
 tool('search_restaurants','Find safe dishes at open restaurants in your city',filters,{dishes:z.array(dish)},q=>s.search(u,q));
 tool('get_menu','Menu filtered by your diet and allergens',{restaurant_id:str},{is_open:z.boolean(),dishes:z.array(dish)},q=>s.menu(u,q.restaurant_id));
 tool('add_to_cart','Set a dish quantity (0 removes); replace_dish_id swaps. Pass limits the user states; they can only tighten.',change,cart,q=>s.setItem(u,q));
 tool('view_cart','Show cart',{},cart,()=>s.viewCart(u));
 tool('preview_order','Preview and get a confirmation id. Show it and wait for the user to approve.',{},{...cart,confirmation_id:str,expires_at:str,needs_extra_confirmation:z.boolean()},()=>s.preview(u));
 tool('place_order','Call only after the user approves. If it returns NEEDS_SECOND_CONFIRMATION, ask again and use the new id.',{confirmation_id:str},{status:str,order_id:str.optional(),confirmation_id:str.optional(),total:num},q=>s.place(u,q));
 tool('track_order','Order status',{order_id:str},order,q=>s.track(u,q));
 tool('cancel_order','Cancel before preparation',{order_id:str},order,q=>s.cancel(u,q));
 return server}
const as=(f:(u:any,r:express.Request)=>Promise<unknown>)=>route(async r=>f(await auth(r),r));
app.patch('/api/me',as(async(u,r)=>{const p=Prof.omit({location:true}).partial().parse(r.body);const set=Object.fromEntries(Object.keys(r.body).filter(k=>k in p).map(k=>[k,(p as any)[k]]));
 if(set.allergens)set.allergens=allergens(set.allergens);if(p.city){const[lat,lng]=centres[p.city];set.location={lat,lng}}
 await User.updateOne({_id:u.id},set);await Cart.updateOne({userId:u.id},{$unset:{conf:1}});return{ok:true}}));
app.get('/api/search',as((u,r)=>s.search(u,z.object({...filters,exclude_allergens:z.string().transform(x=>x.split(',')).optional()}).parse(r.query))));
app.get('/api/restaurants/:id/menu',as((u,r)=>s.menu(u,String(r.params.id))));
app.get('/api/cart',as(u=>s.viewCart(u)));
app.post('/api/cart',as((u,r)=>s.setItem(u,z.object(change).parse(r.body))));
app.post('/api/cart/budget',as((u,r)=>s.approveBudget(u,z.object({amount:num.positive()}).parse(r.body).amount)));
app.post('/api/orders/preview',as(u=>s.preview(u)));
app.post('/api/orders',as((u,r)=>s.place(u,z.object({confirmation_id:str}).parse(r.body))));
app.get('/api/orders',as(u=>s.history(u)));
app.get('/api/orders/:id',as((u,r)=>s.track(u,{order_id:r.params.id})));
app.post('/api/orders/:id/cancel',as((u,r)=>s.cancel(u,{order_id:r.params.id})));
const voiceErr=(st:number)=>new s.Fail(st===401||st===403?'VOICE_KEY_INVALID':st===429?'VOICE_RATE_LIMITED':st===400?'VOICE_BAD_REQUEST':'VOICE_FAILED');
const sarvam = () => {
  const key = process.env.SARVAM_API_KEY?.trim();

  if (!key) {
    throw new s.Fail('VOICE_NOT_CONFIGURED');
  }

  return key;
};// Voice only converts speech and text. The transcript goes through /api/chat, so approval rules are unchanged.
app.post('/api/voice/stt',express.raw({type:()=>true,limit:'5mb'}),as(async(_u,r)=>{const key=sarvam();const fd=new FormData();
 fd.append('file',new Blob([r.body as any],{type:(r.headers['content-type']??'audio/webm').split(';')[0].trim().toLowerCase()}),'speech.webm');fd.append('model',process.env.SARVAM_STT_MODEL??'saaras:v4');fd.append('mode','transcribe');fd.append('language_code','unknown');
 const x=await fetch('https://api.sarvam.ai/speech-to-text',{method:'POST',headers:{'api-subscription-key':key},body:fd}).catch(()=>{throw new s.Fail('VOICE_UNREACHABLE')});
if(!x.ok){
  const details=await x.text();

  console.error("========== SARVAM ERROR ==========");
  console.error("HTTP Status:",x.status);
  console.error("Endpoint:",x.url);
  console.error("Details:",details.replaceAll(key,"[REDACTED]").slice(0,1500));
  console.error("==================================");

  throw voiceErr(x.status);
}
return{transcript:((await x.json())as any).transcript??''}}));
app.post('/api/voice/tts',as(async(_u,r)=>{const key=sarvam();const{text}=z.object({text:z.string().min(1).max(500)}).parse(r.body);
 const x=await fetch('https://api.sarvam.ai/text-to-speech',{method:'POST',headers:{'api-subscription-key':key,'content-type':'application/json'},body:JSON.stringify({text,language_code:process.env.SARVAM_LANG??'en-IN',model:process.env.SARVAM_TTS_MODEL??'bulbul:v3',speaker:process.env.SARVAM_SPEAKER??'shubh'})}).catch(()=>{throw new s.Fail('VOICE_UNREACHABLE')});
 
if(!x.ok){
  const details=await x.text();

  console.error("========== SARVAM ERROR ==========");
  console.error("HTTP Status:",x.status);
  console.error("Endpoint:",x.url);
  console.error("Details:",details.replaceAll(key,"[REDACTED]").slice(0,1500));
  console.error("==================================");

  throw voiceErr(x.status);
}
return{audio:(((await x.json())as any).audios??[]).join('')}}));
app.get('/health',(_q,res)=>void res.json({ok:m.connection.readyState===1}));
app.delete('/api/cart',as(async u=>{await Cart.updateOne({userId:u.id},{$set:{items:[]},$inc:{v:1},$unset:{conf:1,constraints:1,approved_budget:1}});return{ok:true}}));
const busyChats=new Set<string>(); // one in-flight turn per user (single instance)
app.post('/api/chat',async(req,res)=>{let u:any;try{u=await auth(req)}catch{return void res.status(401).json({error:'UNAUTHORIZED'})}
 const body=z.object({message:z.string().min(1).max(1000)}).safeParse(req.body);if(!body.success)return void res.status(400).json({error:'INVALID_INPUT'});
 if(busyChats.has(u.id))return void res.status(409).json({error:'CHAT_BUSY'});busyChats.add(u.id);
 res.writeHead(200,{'content-type':'text/event-stream','cache-control':'no-cache'});const emit=(e:string,d:unknown)=>void res.write(`event: ${e}\ndata: ${JSON.stringify(d)}\n\n`);
 try{await run(u,req.headers.authorization!,body.data.message,emit)}catch(e){console.error(e);emit('failed','Genie is unavailable. Check the server log.')}finally{busyChats.delete(u.id)}res.end()});
app.get('/api/orders/:id/events',async(req,res)=>{try{const u=await auth(req),q={order_id:String(req.params.id)};let o=await s.track(u,q);res.writeHead(200,{'content-type':'text/event-stream'});
 const send=()=>res.write(`event: status\ndata: ${JSON.stringify(o)}\n\n`);send();const t=setInterval(async()=>{o=await s.track(u,q);send();if(['DELIVERED','CANCELLED'].includes(o.status)){clearInterval(t);res.end()}},5000);res.on('close',()=>clearInterval(t))}catch{res.status(404).end()}});
app.all('/mcp',async(req,res)=>{let u;try{u=await auth(req)}catch{return void res.status(401).json({error:'UNAUTHORIZED'})}
 const t=new StreamableHTTPServerTransport({sessionIdGenerator:undefined});res.on('close',()=>t.close());
 await mcp(u).connect(t);await t.handleRequest(req,res,req.body)});
await m.connect(process.env.MONGODB_URI!);export const http=app.listen(process.env.PORT??3000);
