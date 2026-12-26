export const ALLERGENS=['peanut','tree_nut','dairy','egg','soy','shellfish','gluten'];
const alias:Record<string,string>={peanuts:'peanut',groundnut:'peanut',nuts:'tree_nut',milk:'dairy',lactose:'dairy',eggs:'egg',soya:'soy',wheat:'gluten'};
export function allergens(list:string[]){return list.flatMap(x=>{const k=x.trim().toLowerCase().replace(/ /g,'_');
 if(k==='nuts')return['peanut','tree_nut'];const a=alias[k]??k;if(!ALLERGENS.includes(a))throw new Error('UNKNOWN_ALLERGEN: '+x);return[a]})}
export type Profile={diet:string;allergens:string[]};
export function unsafe(u:Profile,d:{veg_type:string;jain_friendly:boolean;allergens:string[]}){
 if(d.allergens.some(a=>u.allergens.includes(a)))return'ALLERGEN';
 if((u.diet==='veg'&&d.veg_type!=='veg')||(u.diet==='jain'&&(d.veg_type!=='veg'||!d.jain_friendly))||(u.diet==='eggetarian'&&d.veg_type==='nonveg'))return'DIET';
 return null}
// Assumes 20 km/h average travel speed.
export function eta(prep:number,a:{lat:number;lng:number},b:{lat:number;lng:number}){const r=Math.PI/180;
 const h=Math.sin((b.lat-a.lat)*r/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin((b.lng-a.lng)*r/2)**2;
 return Math.ceil(prep+12742*Math.asin(Math.sqrt(h))*3)}
