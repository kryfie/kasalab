const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
async function equal(a,b){const hash=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));const [x,y]=await Promise.all([hash(a),hash(b)]);let diff=0;for(let i=0;i<x.length;i++)diff|=x[i]^y[i];return diff===0}
export async function onRequest({request,env}){
 if(!env.FEEDBACK_DB||!env.ADMIN_PASSWORD||env.ADMIN_PASSWORD.length<10)return reply({error:'Logowanie jest chwilowo niedostępne.'},503);
 const origin=request.headers.get('Origin');if(origin&&origin!==new URL(request.url).origin)return reply({error:'Niedozwolone źródło.'},403);
 if(!['GET','POST'].includes(request.method))return reply({error:'Niedozwolona metoda.'},405);
 const token=request.headers.get('Authorization')||'';
 const db=env.FEEDBACK_DB;
 try{
  // Atomic per-IP attempt reservation; never store the raw address.
  const encoder=new TextEncoder();
  const hmac=await crypto.subtle.importKey('raw',encoder.encode(env.FEEDBACK_RATE_SECRET||env.ADMIN_PASSWORD),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const digest=await crypto.subtle.sign('HMAC',hmac,encoder.encode('admin|'+(request.headers.get('CF-Connecting-IP')||'unknown')));
  const key=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
  const now=Math.floor(Date.now()/1000);
  await db.prepare('CREATE TABLE IF NOT EXISTS admin_attempts (key TEXT PRIMARY KEY, attempts INTEGER NOT NULL, expires INTEGER NOT NULL)').run();
  await db.prepare('DELETE FROM admin_attempts WHERE expires<=?').bind(now).run();
  const reserved=await db.prepare('INSERT INTO admin_attempts (key,attempts,expires) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET attempts=admin_attempts.attempts+1,expires=excluded.expires WHERE admin_attempts.attempts<5 RETURNING attempts').bind(key,now+900).first();
  if(!reserved)return reply({error:'Zbyt wiele prób. Spróbuj ponownie za 15 minut.'},429);
  if(token.length>1024||!await equal(token,'Bearer '+env.ADMIN_PASSWORD))return reply({error:'Nieprawidłowe hasło.'},401);
  await db.prepare('DELETE FROM admin_attempts WHERE key=?').bind(key).run();
  await db.prepare('CREATE TABLE IF NOT EXISTS feedback_read (id INTEGER PRIMARY KEY)').run();
  await db.batch([db.prepare("DELETE FROM feedback WHERE created_at<datetime('now','-12 months')"),db.prepare("DELETE FROM feedback_read WHERE id NOT IN (SELECT id FROM feedback)"),db.prepare("DELETE FROM feedback_rate WHERE created_at<datetime('now','-1 day')")]);
  if(request.method==='POST'){
   if(!request.headers.get('Content-Type')?.startsWith('application/json'))return reply({error:'Nieprawidłowy format.'},415);
   const raw=await request.text();if(raw.length>1024)return reply({error:'Za długie żądanie.'},413);
   let body;try{body=JSON.parse(raw)}catch{return reply({error:'Nieprawidłowe dane.'},400)}
   const {id,action}=body||{};if(!Number.isSafeInteger(id)||id<1)return reply({error:'Nieprawidłowe ID.'},400);
   if(action==='read')await db.prepare('INSERT OR IGNORE INTO feedback_read (id) SELECT id FROM feedback WHERE id=?').bind(id).run();
   else if(action==='unread')await db.prepare('DELETE FROM feedback_read WHERE id=?').bind(id).run();
   else if(action==='delete')await db.batch([db.prepare('DELETE FROM feedback_read WHERE id=?').bind(id),db.prepare('DELETE FROM feedback WHERE id=?').bind(id)]);
   else return reply({error:'Nieznana operacja.'},400);
  }
  const url=new URL(request.url),offset=Math.max(0,Math.min(1000000,Number(url.searchParams.get('offset'))||0));if(!Number.isSafeInteger(offset))return reply({error:'Nieprawidłowa strona.'},400);
  const unread=url.searchParams.get('unread')==='1',where=unread?' WHERE r.id IS NULL':'';
  const list=await db.prepare('SELECT f.*,CASE WHEN r.id IS NULL THEN 0 ELSE 1 END AS is_read FROM feedback f LEFT JOIN feedback_read r ON f.id=r.id'+where+' ORDER BY f.id DESC LIMIT 50 OFFSET ?').bind(offset).all();
  const stats=await db.prepare('SELECT count(*) AS total,count(*)-count(r.id) AS unread FROM feedback f LEFT JOIN feedback_read r ON f.id=r.id').first();
  return reply({messages:list.results,stats});
 }catch{return reply({error:'Nie udało się odczytać bazy.'},503)}
}
