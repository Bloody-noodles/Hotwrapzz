import type { APIRoute } from "astro";
import { menuItems } from "../../../data/menu";
export const prerender = false;
type Message={role:"user"|"assistant";content:string};
const schema={type:"OBJECT",properties:{reply:{type:"STRING"},suggestions:{type:"ARRAY",items:{type:"OBJECT",properties:{itemId:{type:"STRING"},quantity:{type:"INTEGER"}},required:["itemId","quantity"]}}},required:["reply","suggestions"]};
const rate=new Map<string,{count:number;until:number}>();
const money=(n:number)=>"₦"+n.toLocaleString("en-NG");
const jsonError=(error:string,status:number)=>new Response(JSON.stringify({error}),{status,headers:{"Content-Type":"application/json"}});
function decode(raw:string){const cleaned=raw.replace(/^\`\`\`(?:json)?\s*/i,"").replace(/\s*\`\`\`$/,"").trim();try{return JSON.parse(cleaned);}catch{const a=cleaned.indexOf("{"),b=cleaned.lastIndexOf("}");if(a>=0&&b>a){try{return JSON.parse(cleaned.slice(a,b+1));}catch{}}return null;}}
export const POST:APIRoute=async({request,clientAddress})=>{
 const ip=clientAddress||"unknown",now=Date.now(),bucket=rate.get(ip);
 if(bucket&&bucket.until>now&&bucket.count>=15)return jsonError("Too many messages at once. Please wait a minute.",429);
 if(!bucket||bucket.until<=now)rate.set(ip,{count:1,until:now+60000});else bucket.count++;
 let body:any;try{body=await request.json();}catch{return jsonError("Please send a valid message.",400);}
 if(!Array.isArray(body.messages)||body.messages.length<1||body.messages.length>10)return jsonError("Please send a shorter conversation.",400);
 const messages:Message[]=[];
 for(const m of body.messages){if(!m||!["user","assistant"].includes(m.role)||typeof m.content!=="string"||!m.content.trim()||m.content.length>800)return jsonError("Messages must be between 1 and 800 characters.",400);messages.push({role:m.role,content:m.content.trim()});}
 const basket=(Array.isArray(body.cart)?body.cart.slice(0,40):[]).map((line:any)=>{if(!line||typeof line.itemId!=="string"||!Number.isInteger(line.quantity)||line.quantity<1||line.quantity>50)return null;const item=menuItems.find(x=>x.id===line.itemId);return item?{name:item.name,quantity:line.quantity,total:item.price*line.quantity}:null;}).filter(Boolean);
 const total=basket.reduce((sum:number,line:any)=>sum+line.total,0),last=messages[messages.length-1].content;
 if(/\b(bag|basket|cart|order total)\b/i.test(last)&&/\b(what|which|how much|total|currently|in|have|show|contents|items?)\b/i.test(last)){return Response.json({reply:basket.length?"Your bag has "+basket.map((x:any)=>x.quantity+" × "+x.name+" ("+money(x.total)+")").join(", ")+". Subtotal: "+money(total)+".":"Your bag is currently empty. Add items from the menu or use one of my suggestions.",suggestions:[]});}
 const key=import.meta.env.GEMINI_API_KEY;if(!key)return jsonError("The assistant needs GEMINI_API_KEY configured in the hosting environment before it can answer.",503);
 const catalogue=menuItems.map(({id,name,category,price,note})=>({id,name,category,price:money(price),note:note||null}));
 const instruction="You are the Hotwrapzzz food guide for a food business in Jahi, Abuja. Be concise, natural and helpful. Use only this menu catalogue for item names, prices, categories and notes. Never invent ingredients, allergens, portions, stock, availability, delivery coverage, fees, payment methods or preparation times. If information is missing, say the team must confirm. Do not invent taste or dietary claims. Prices are Nigerian naira. The website bag is the source of truth. Basket snapshot: "+JSON.stringify(basket.map((x:any)=>({name:x.name,quantity:x.quantity,total:money(x.total)})))+"; subtotal "+money(total)+". A suggestion is not in the bag until the customer taps Add to bag. Return suggestions only when the customer clearly asks to add specific menu items. Never claim an order was placed, paid or sent; customer completes WhatsApp handoff. Use only exact menu IDs. For unrelated topics, briefly steer back to menu. Return JSON. MENU: "+JSON.stringify(catalogue);
 let result:Response|null=null;
 for(const model of ["gemini-3.5-flash-lite","gemini-3.8-flash"]){try{const r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+model+":generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":key},body:JSON.stringify({systemInstruction:{parts:[{text:instruction}]},contents:messages.map(m=>({role:m.role==="assistant"?"model":"user",parts:[{text:m.content}]})),generationConfig:{temperature:.45,maxOutputTokens:450,responseMimeType:"application/json",responseSchema:schema}}),signal:AbortSignal.timeout(12000)});if(r.ok){result=r;break;}if(r.status!==429&&r.status!==503){result=r;break;}}catch{}}
 if(!result)return jsonError("The food guide is busy. Please try again shortly.",503);
 if(!result.ok){console.error("Hotwrapzzz Gemini error",result.status,await result.text());return jsonError(result.status===429||result.status===503?"The food guide is busy. Please try again shortly.":"The food guide could not respond. Please try again.",502);}
 const data=await result.json(),raw=data.candidates?.[0]?.content?.parts?.map((p:any)=>p.text||"").join("")||"",decoded=decode(raw);
 if(!decoded||typeof decoded.reply!=="string")return jsonError("The food guide couldn't form a reply. Please try again.",502);
 const ids=new Set(menuItems.map(x=>x.id)),suggestions=(Array.isArray(decoded.suggestions)?decoded.suggestions:[]).filter((x:any)=>x&&ids.has(x.itemId)&&Number.isInteger(x.quantity)&&x.quantity>0&&x.quantity<=10).slice(0,4).map((x:any)=>({itemId:x.itemId,quantity:x.quantity}));
 return Response.json({reply:decoded.reply.slice(0,1200),suggestions});
};
