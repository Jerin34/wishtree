import { createHmac, randomUUID } from "node:crypto";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const json = (data: unknown, status=200) => Response.json(data,{status,headers:{"Cache-Control":"no-store"}});
const fields = "id,name,message,style,created_at";
type DbCard={id:string;name:string;message:string;style:string;created_at:number};
const toCard=(c:DbCard)=>({id:c.id,name:c.name,message:c.message,style:c.style,createdAt:c.created_at});
async function rest(params:Record<string,string>,options:RequestInit={}){
 const base=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!base||!key)throw new Error("Supabase credentials are missing");
 const url=new URL("/rest/v1/cards",base);
 Object.entries(params).forEach(([k,v])=>url.searchParams.set(k,v));
 const result=await fetch(url,{...options,headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json",...options.headers},cache:"no-store"});
 if(!result.ok)throw new Error("Database request failed");
 return result;
}
async function exactCount(params:Record<string,string>){
 const r=await rest({...params,select:"id",limit:"1"},{headers:{Prefer:"count=exact"}});
 const total=r.headers.get("content-range")?.split("/").pop();
 await r.text();
 if(!total||!/^\d+$/.test(total))throw Error("Count unavailable");
 return Number(total);
}
export async function GET(request:Request){
 try{
  const id=new URL(request.url).searchParams.get("id");
  if(id){
   if(!/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(id))return json({error:"Wish not found."},404);
   const r=await rest({id:"eq."+id,select:fields,limit:"1"});
   const rows=await r.json() as DbCard[];return rows[0]?json({card:toCard(rows[0])}):json({error:"Wish not found."},404);
  }
  const [r,total]=await Promise.all([rest({select:fields,order:"created_at.desc",limit:"80"}),exactCount({})]);
  const rows=await r.json() as DbCard[];
  return json({cards:rows.map(toCard),total});
 }catch{return json({error:"The tree is temporarily unavailable. Please try again."},503)}
}
export async function POST(request:Request){
 try{
  const raw=await request.text();if(raw.length>3000)return json({error:"Card is too long."},400);
  let body;try{body=JSON.parse(raw)}catch{return json({error:"Invalid card."},400)}
  if(!body||typeof body!=="object")return json({error:"Invalid card."},400);
  const name=typeof body.name==="string"?body.name.trim():"",message=typeof body.message==="string"?body.message.trim():"",style=body.style;
  if(name.length>32||message.length<3||message.length>180||!["classic","snow","berry","gold"].includes(style))return json({error:"Please enter a wish of 3–180 characters and a name of at most 32 characters."},400);
  if(/https?:\/\/|www\.|\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b|\b\d{8,}\b/i.test(name+" "+message))return json({error:"Please leave out links and contact details."},400);
  const salt=process.env.RATE_LIMIT_SALT;if(!salt)throw Error("Missing rate-limit salt");
  const ip=request.headers.get("x-vercel-forwarded-for")||request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||"unknown";
  const hash=createHmac("sha256",salt).update(ip).digest("hex"),now=Date.now();
  const recent=await exactCount({client_hash:"eq."+hash,created_at:"gt."+(now-60000)});
  if(recent>=3)return json({error:"Please wait a minute before adding another card."},429);
  const card={id:randomUUID(),name:name||"A Christmas friend",message,style,created_at:now};
  await rest({}, {method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify({...card,client_hash:hash})});
  return json({card:toCard(card)},201);
 }catch{return json({error:"We couldn't add your wish just now. Please try again."},503)}
}
