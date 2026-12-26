import m,{Schema}from'mongoose';
const S=String,N=Number,B=Boolean;
const item=new Schema({dish_id:{type:S,required:true},quantity:{type:N,required:true,min:1,max:20}},{_id:false});
export const User=m.model('User',new Schema({email:{type:S,unique:true,sparse:true},hash:S,diet:{type:S,enum:['veg','jain','eggetarian','nonveg'],required:true},allergens:[S],city:{type:S,required:true},budget:{type:N,required:true},address:S,location:{lat:N,lng:N}}));
export const Restaurant=m.model('Restaurant',new Schema({id:{type:S,unique:true},name:S,city:S,cuisine:S,description:S,lat:N,lng:N,rating:N,open_hours:S,is_open:B,price_band:N}));
export const Dish=m.model('Dish',new Schema({id:{type:S,unique:true},restaurant_id:{type:S,index:true},name:S,veg_type:S,jain_friendly:B,spice_level:N,allergens:[S],price:N,prep_minutes:N,rating:N}));
export const Cart=m.model('Cart',new Schema({userId:{type:S,unique:true},items:[item],v:{type:N,default:0},constraints:{max_total:N,max_eta:N,diet:S,allergens:[S]},approved_budget:N,conf:{id:S,exp:N,total:N,stage:N}},{minimize:false}));
export const Order=m.model('Order',new Schema({userId:{type:S,index:true},confirmationId:{type:S,unique:true},items:[Schema.Types.Mixed],total:N,cancelled:B},{timestamps:true}));
