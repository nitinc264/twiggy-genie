import{randomUUID}from'node:crypto';import m from'mongoose';import{Restaurant,Dish,Cart,Order}from'./db.ts';import{unsafe,eta,allergens}from'./guard.ts';
export class Fail extends Error{}
const fail=(c:string):never=>{throw new Fail(c)};
const view=(d:any,r:any,u:any)=>({dish_id:d.id,name:d.name,price:d.price,veg_type:d.veg_type,jain_friendly:d.jain_friendly,allergens:[...d.allergens],spice_level:d.spice_level,rating:d.rating,restaurant_id:r.id,restaurant:r.name,eta_minutes:eta(d.prep_minutes,r,u.location)});
// Request constraints only add restrictions on top of the profile.
const blocked=(u:any,c:any,d:any)=>unsafe(u,d)??unsafe({diet:c?.diet??'nonveg',allergens:c?.allergens??[]},d);
// Retries on the cart version, so parallel searches cannot overwrite each other's stated limits.
async function persist(userId:string,q:any){for(let i=0;i<12;i++){const c=await cartOf(userId);const kept=tighten(c.constraints??{},q);
 if(!(q.diet||q.exclude_allergens?.length||q.max_eta||q.max_total))return kept;
 const w=await Cart.updateOne({userId,v:c.v},{$set:{constraints:kept},$inc:{v:1},$unset:{conf:1}});if(w.modifiedCount)return kept}return fail('CART_CHANGED_RETRY')}
export async function search(u:any,q:any){
 const rs=await Restaurant.find({city:u.city,is_open:true,...(q.cuisine&&{cuisine:q.cuisine}),...(q.min_rating&&{rating:{$gte:q.min_rating}})}).lean();
 const by=new Map(rs.map((r:any)=>[r.id,r]));
 const text=q.query?.toLowerCase();
 const ds=await Dish.find({restaurant_id:{$in:[...by.keys()]},...(q.max_price&&{price:{$lte:q.max_price}}),spice_level:{$gte:q.min_spice??0,$lte:q.max_spice??5}}).sort({rating:-1}).lean();
 const c=await cartOf(u.id);const kept=await persist(u.id,q);const eta_max=Math.min(q.max_eta??Infinity,kept.max_eta??Infinity);
 const extra={diet:q.diet,allergens:allergens(q.exclude_allergens??[])};
 return{dishes:ds.filter((d:any)=>!blocked(u,extra,d)&&!blocked(u,kept,d)&&d.price<=limit(u,{...c,constraints:kept})&&(!text||`${d.name} ${by.get(d.restaurant_id)!.name}`.toLowerCase().includes(text))).map((d:any)=>view(d,by.get(d.restaurant_id),u)).filter(d=>d.eta_minutes<=eta_max).slice(0,20)}}
export async function menu(u:any,id:string){const r:any=await Restaurant.findOne({id}).lean()??fail('NOT_FOUND');
 const ds=await Dish.find({restaurant_id:id}).lean();return{is_open:!!r.is_open,dishes:ds.filter(d=>!unsafe(u,d as any)).map(d=>view(d,r,u))}}
const rank=['nonveg','eggetarian','veg','jain'];
// Request limits only ever tighten.
const tighten=(old:any,q:any)=>{const min=(a?:number,b?:number)=>a&&b?Math.min(a,b):a??b;
 return{max_total:min(old.max_total,q.max_total),max_eta:min(old.max_eta,q.max_eta),diet:rank[Math.max(rank.indexOf(old.diet??'nonveg'),rank.indexOf(q.diet??'nonveg'))],allergens:[...new Set([...old.allergens??[],...allergens(q.exclude_allergens??[])])]}};
const cartOf=(userId:string):Promise<any>=>Cart.findOneAndUpdate({userId},{$setOnInsert:{items:[],v:0}},{upsert:true,returnDocument:'after'}).lean();
const limit=(u:any,c:any)=>Math.min(c.approved_budget??u.budget,c.constraints?.max_total??Infinity);
async function price(u:any,items:any[],c:any,enforce=true){const lines=[];for(const i of items){
  const d:any=await Dish.findOne({id:i.dish_id}).lean()??fail('NOT_FOUND');const r:any=await Restaurant.findOne({id:d.restaurant_id}).lean()??fail('NOT_FOUND');
  if(enforce){if(!r.is_open)fail('RESTAURANT_CLOSED');if(r.city!==u.city)fail('OUTSIDE_CITY');const bad=blocked(u,c.constraints,d);if(bad)fail(bad+'_VIOLATION');
   if(c.constraints?.max_eta&&eta(d.prep_minutes,r,u.location)>c.constraints.max_eta)fail('ETA_VIOLATION')}
  lines.push({...view(d,r,u),quantity:i.quantity,line_total:d.price*i.quantity})}
 const total=lines.reduce((s,l)=>s+l.line_total,0);if(enforce&&total>limit(u,c))fail(`OVER_BUDGET: total ${total}, limit ${limit(u,c)}`);
 if(new Set(lines.map(l=>l.restaurant_id)).size>1)fail('ONE_RESTAURANT_PER_CART');return{items:lines,total}}
export async function viewCart(u:any){const c=await cartOf(u.id);return price(u,c.items,c,false)}
export async function setItem(u:any,q:any){const c=await cartOf(u.id);
 const constraints=tighten(c.constraints??{},q);
 const items=c.items.filter((i:any)=>i.dish_id!==q.dish_id&&i.dish_id!==q.replace_dish_id);
 if(q.quantity>0)items.push({dish_id:q.dish_id,quantity:q.quantity});
 // Removals are always allowed, so a user can get back within limits.
 const out=await price(u,items,{...c,constraints},q.quantity>0);
 const w=await Cart.updateOne({userId:u.id,v:c.v},{$set:{items,constraints},$inc:{v:1},$unset:{conf:1}});if(!w.modifiedCount)fail('CART_CHANGED_RETRY');return out}
export async function preview(u:any){const c=await cartOf(u.id);if(!c.items.length)fail('EMPTY_CART');
 const out=await price(u,c.items,c);const conf={id:randomUUID(),exp:Date.now()+300_000,total:out.total,stage:1};
 const w=await Cart.updateOne({userId:u.id,v:c.v},{$set:{conf}});if(!w.matchedCount)fail('CART_CHANGED_RETRY');
 return{...out,confirmation_id:conf.id,expires_at:new Date(conf.exp).toISOString(),needs_extra_confirmation:out.total>2000}}
export async function place(u:any,q:any){const used=await Order.findOne({userId:u.id,confirmationId:q.confirmation_id});if(used)fail(`ALREADY_USED: order ${used!._id}`);
 const c=await cartOf(u.id);if(c.conf?.id!==q.confirmation_id||c.conf.exp<Date.now())fail('INVALID_CONFIRMATION');
 const out=await price(u,c.items,c);if(out.total!==c.conf.total)fail('PRICE_CHANGED');
 const match=()=>({userId:u.id,v:c.v,'conf.id':q.confirmation_id,'conf.exp':{$gt:Date.now()}});
 if(out.total>2000&&c.conf.stage===1){const id=randomUUID();const w=await Cart.updateOne(match(),{$set:{'conf.id':id,'conf.stage':2}});if(!w.modifiedCount)fail('INVALID_CONFIRMATION');
  return{status:'NEEDS_SECOND_CONFIRMATION',confirmation_id:id,total:out.total}}
 // One transaction: the cart is cleared only if the order is written.
 return m.connection.transaction(async session=>{
  const w=await Cart.updateOne(match(),{$set:{items:[]},$inc:{v:1},$unset:{conf:1,constraints:1,approved_budget:1}},{session});if(!w.modifiedCount)fail('INVALID_CONFIRMATION');
  const[o]=await Order.create([{userId:u.id,confirmationId:q.confirmation_id,...out,cancelled:false}],{session});
  return{order_id:String(o._id),status:'PLACED',total:out.total}})}
export async function approveBudget(u:any,amount:number){await cartOf(u.id);await Cart.updateOne({userId:u.id},{$set:{approved_budget:amount},$inc:{v:1},$unset:{conf:1,'constraints.max_total':1}});return{budget:amount}}
export const history=async(u:any)=>({orders:(await Order.find({userId:u.id}).sort({createdAt:-1}).lean()).map(o=>({order_id:String(o._id),total:o.total,items:o.items,status:status(o)}))});
const STEPS=['PLACED','ACCEPTED','PREPARING','OUT_FOR_DELIVERY','DELIVERED'];
// Status derives from stored time, so it survives restarts (30 s per step).
const status=(o:any)=>o.cancelled?'CANCELLED':STEPS[Math.min(4,Math.floor((Date.now()-o.createdAt)/30_000))];
const own=async(u:any,_id:string)=>await Order.findOne({_id,userId:u.id}).catch(()=>null)??fail('ORDER_NOT_FOUND');
export async function track(u:any,q:any){const o=await own(u,q.order_id);return{order_id:q.order_id,status:status(o)}}
export async function cancel(u:any,q:any){const o=await own(u,q.order_id);if(!['PLACED','ACCEPTED'].includes(status(o)))fail('CANNOT_CANCEL');
 o.set('cancelled',true);await o.save();return{order_id:q.order_id,status:'CANCELLED'}}
