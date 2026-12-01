const respond=(payload,status=200)=>new Response(JSON.stringify(payload),{status,headers:{
  'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'
}});
export async function onRequest({request,env}) {
  if(request.method!=='POST')return respond({ok:false,error:'Nieobsługiwana metoda.'},405);
  const origin=request.headers.get('Origin');
  if(origin&&origin!==new URL(request.url).origin)return respond({ok:false,error:'Nieprawidłowe źródło żądania.'},403);
  if(!request.headers.get('Content-Type')?.startsWith('application/json'))return respond({ok:false,error:'Nieprawidłowy format.'},415);
  if(!env.FEEDBACK_DB)return respond({ok:false,error:'Formularz nie jest jeszcze połączony z bazą. Spróbuj później.'},503);
  let body;
  try {const raw=await request.text();if(raw.length>12000)return respond({ok:false,error:'Wiadomość jest za długa.'},413);body=JSON.parse(raw)}
  catch{return respond({ok:false,error:'Nieprawidłowe dane.'},400)}
  if(!body||typeof body!=='object'||Array.isArray(body))return respond({ok:false,error:'Nieprawidłowe dane.'},400);
  const str=k=>typeof body[k]==='string'?body[k].trim():'';
  if(str('website'))return respond({ok:false,error:'Nie udało się potwierdzić formularza.'},400);
  const name=str('name'),email=str('email'),subject=str('subject'),message=str('message');
  if(name.length>80||email.length>254||message.length<5||message.length>2000||!['Sugestia','Błąd w grze','Pytanie','Inne'].includes(subject)||(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))return respond({ok:false,error:'Sprawdź dane i treść wiadomości (5–2000 znaków).'},400);
  // Only process a pseudonymous daily fingerprint for rate limiting; no raw IP retained.
  const day=new Date().toISOString().slice(0,10);
  const ip=request.headers.get('CF-Connecting-IP')||'unknown';
  const secret=env.FEEDBACK_RATE_SECRET||'feedback-rate-limit-v1';
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(secret+'|'+day+'|'+ip));
  const key=Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
  try{
    await env.FEEDBACK_DB.prepare("DELETE FROM feedback_rate WHERE created_at < datetime('now','-1 day')").run();
    const rate=await env.FEEDBACK_DB.prepare("INSERT INTO feedback_rate (key,created_at,count) VALUES (?,datetime('now'),1) ON CONFLICT(key) DO UPDATE SET count=count+1 WHERE count<5 RETURNING count").bind(key).first();
    if(!rate)return respond({ok:false,error:'Limit wiadomości na dziś został osiągnięty. Spróbuj jutro.'},429);
    await env.FEEDBACK_DB.prepare("DELETE FROM feedback WHERE created_at < datetime('now','-12 months')").run();
    await env.FEEDBACK_DB.prepare('INSERT INTO feedback (name,email,subject,message) VALUES (?,?,?,?)').bind(name||null,email||null,subject,message).run();
    return respond({ok:true});
  }catch{return respond({ok:false,error:'Nie udało się zapisać wiadomości. Spróbuj później.'},503)}
}
