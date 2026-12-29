const ACCESS_HASH="b80830a8082e44ac502f7f30700bac3cd9c3f7fa1f7adb1d02c827f538881f59";
const DEFAULT_STATE={"links":[{"id":"higgs","name":"Higgsfield","url":"https://higgsfield.ai/","desc":"AI video and image generation","category":"AI Production","mark":"H","color":"#d9f36a","ink":"#171a10"},{"id":"faceless","name":"Faceless Studio","url":"https://higgsfield.ai/faceless-studio","desc":"Create narrated faceless videos","category":"AI Production","mark":"F","color":"#d9f36a","ink":"#171a10"},{"id":"revid","name":"Revid AI","url":"https://www.revid.ai/tools/faceless-video","desc":"Test and create narrated shorts","category":"AI Production","mark":"R","color":"#5745d9"},{"id":"chatgpt","name":"ChatGPT","url":"https://chatgpt.com/","desc":"Scripts, prompts and content ideas","category":"AI Production","mark":"AI","color":"#e7e9ef","ink":"#171923"},{"id":"comfy","name":"ComfyUI","url":"https://www.comfy.org/","desc":"Local image generation","category":"AI Production","mark":"C","color":"#557cca"},{"id":"ollama","name":"Ollama","url":"https://ollama.com/","desc":"Local language models","category":"AI Production","mark":"O","color":"#e5e6ed","ink":"#171923"},{"id":"youtube","name":"YouTube Studio","url":"https://studio.youtube.com/","desc":"Manage uploads and analytics","category":"Social Platforms","mark":"▶","color":"#e52f40"},{"id":"tiktok","name":"TikTok","url":"https://www.tiktok.com/","desc":"Manage TikTok content","category":"Social Platforms","mark":"♪","color":"#282b38"},{"id":"instagram","name":"Instagram","url":"https://www.instagram.com/","desc":"Manage Reels and profile","category":"Social Platforms","mark":"◎","color":"#b44891"},{"id":"buffer","name":"Buffer","url":"https://buffer.com/","desc":"Schedule and publish posts","category":"Publishing & Automation","mark":"▰","color":"#35a98c","ink":"#101f1b"},{"id":"n8n","name":"n8n","url":"https://n8n.io/","desc":"Build automated workflows","category":"Publishing & Automation","mark":"n8","color":"#d34d73"},{"id":"googlecloud","name":"Google Cloud","url":"https://console.cloud.google.com/","desc":"YouTube API configuration","category":"Publishing & Automation","mark":"G","color":"#4386ec"},{"id":"meta","name":"Meta for Developers","url":"https://developers.facebook.com/","desc":"Instagram API setup","category":"Publishing & Automation","mark":"∞","color":"#246ce3"},{"id":"gmail","name":"Gmail","url":"https://mail.google.com/","desc":"Dedicated creator email","category":"Accounts & Tools","mark":"M","color":"#e6e9f1","ink":"#c63838"},{"id":"google","name":"Create Google account","url":"https://accounts.google.com/signup","desc":"Register a creator account","category":"Accounts & Tools","mark":"G","color":"#4386ec"},{"id":"higgspricing","name":"Higgsfield pricing","url":"https://higgsfield.ai/pricing?source=home_promo_card","desc":"Review plans and credits","category":"Accounts & Tools","mark":"H","color":"#d9f36a","ink":"#171a10"},{"id":"tiktoksignup","name":"TikTok sign up","url":"https://www.tiktok.com/signup","desc":"Create a new TikTok account","category":"Accounts & Tools","mark":"♪","color":"#282b38"},{"id":"instasignup","name":"Instagram sign up","url":"https://www.instagram.com/accounts/emailsignup/","desc":"Create a new Instagram account","category":"Accounts & Tools","mark":"◎","color":"#b44891"},{"id":"ffmpeg","name":"FFmpeg","url":"https://ffmpeg.org/","desc":"Local video rendering","category":"Accounts & Tools","mark":"FF","color":"#25784d"},{"id":"kokoro","name":"Kokoro TTS","url":"https://huggingface.co/hexgrad/Kokoro-82M","desc":"Local AI narration","category":"Accounts & Tools","mark":"K","color":"#d69c3d","ink":"#231a0c"}],"favorites":[]};
const CATEGORIES=new Set(["AI Production","Social Platforms","Publishing & Automation","Accounts & Tools"]);
const headers={"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff","referrer-policy":"no-referrer"};
const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers});
async function authorized(request){
  const token=(request.headers.get("Authorization")||"").replace(/^Bearer /,"");
  if(!/^[A-Za-z0-9_-]{43}$/.test(token))return false;
  const digest=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token)));
  const hex=Array.from(digest,x=>x.toString(16).padStart(2,"0")).join("");
  let diff=0;for(let i=0;i<64;i++)diff|=hex.charCodeAt(i)^ACCESS_HASH.charCodeAt(i);return diff===0;
}
const isText=(v,n)=>typeof v==="string"&&v.length<=n;
const isColor=v=>typeof v==="string"&&/^#[a-fA-F0-9]{6}$/.test(v);
function validState(s){
 if(!s||!Array.isArray(s.links)||s.links.length>150||!Array.isArray(s.favorites)||s.favorites.length>150)return false;
 const ids=new Set();
 for(const x of s.links){
  if(!x||typeof x.id!=="string"||!/^[a-zA-Z0-9_-]{1,80}$/.test(x.id)||ids.has(x.id)||!isText(x.name,70)||!x.name.trim()||!isText(x.desc,100)||!isText(x.url,2048)||!CATEGORIES.has(x.category)||!isText(x.mark,10)||!isColor(x.color)||(x.ink!==undefined&&!isColor(x.ink)))return false;
  try{const u=new URL(x.url);if(!["http:","https:"].includes(u.protocol)||u.username||u.password)return false}catch{return false}ids.add(x.id)
 }
 return new Set(s.favorites).size===s.favorites.length&&s.favorites.every(id=>typeof id==="string"&&ids.has(id));
}
let initialization;
async function initialize(db){
 if(!initialization)initialization=(async()=>{
  await db.prepare("CREATE TABLE IF NOT EXISTS workspace (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, state TEXT NOT NULL)").run();
  await db.prepare("INSERT OR IGNORE INTO workspace (id,revision,state) VALUES (1,0,?)").bind(JSON.stringify(DEFAULT_STATE)).run();
 })().catch(err=>{initialization=undefined;throw err});
 return initialization;
}
async function read(db){const row=await db.prepare("SELECT revision,state FROM workspace WHERE id=1").first();if(!row)throw Error("workspace missing");return {revision:row.revision,state:JSON.parse(row.state)}}
export default {async fetch(request,env){
 const url=new URL(request.url);
 if(url.pathname!=="/api/workspace")return env.ASSETS.fetch(request);
 if(!await authorized(request))return json({error:"Private team link required"},401);
 if(!env.DB)return json({error:"Database not configured"},503);
 if(!["GET","PUT"].includes(request.method))return json({error:"Method not allowed"},405);
 try{
  await initialize(env.DB);
  if(request.method==="GET")return json(await read(env.DB));
  const origin=request.headers.get("Origin");if(origin&&origin!==url.origin)return json({error:"Invalid origin"},403);
  const text=await request.text();if(text.length>260000)return json({error:"Request too large"},413);
  let input;try{input=JSON.parse(text)}catch{return json({error:"Invalid JSON"},400)}
  if(!input||!Number.isSafeInteger(input.revision)||input.revision<0||!validState(input.state))return json({error:"Invalid workspace"},400);
  const result=await env.DB.prepare("UPDATE workspace SET state=?,revision=revision+1 WHERE id=1 AND revision=?").bind(JSON.stringify(input.state),input.revision).run();
  if(result.meta.changes!==1)return json(await read(env.DB),409);
  return json({revision:input.revision+1,state:input.state});
 }catch{return json({error:"Workspace temporarily unavailable"},503)}
}};
