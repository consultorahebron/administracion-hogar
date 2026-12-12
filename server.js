import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const home=readFileSync(new URL('./public/index.html',import.meta.url))
const logo=readFileSync(new URL('./public/emblema.png',import.meta.url))
export function app(env=process.env,request=fetch){
 const base=(env.SUPABASE_URL||'').replace(/\/$/,'')
 const apikey=env.SUPABASE_PUBLISHABLE_KEY||''
 const configured=/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(base)&&apikey.startsWith('sb_publishable_')
 const demo=env.DEMO_MODE==='true'||(!env.DEMO_MODE&&!base&&!apikey)
 const page=demo?home.toString().replace('const demo=false','const demo=true'):home
 return createServer(async(req,res)=>{
  const send=(status,obj)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(obj))}
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
  const route=req.method+' '+req.url
  if(route==='GET /health')return send(demo||configured?200:503,{configured,demo})
  if(route==='GET /'||route==='HEAD /'||route==='GET /emblema.png'||route==='HEAD /emblema.png'){
   let image=req.url==='/emblema.png'
   res.writeHead(200,{'Content-Type':image?'image/png':'text/html; charset=utf-8'})
   return res.end(image?logo:page)
  }
  if(demo)return send(404,{})
  if(!configured)return send(503,{})
  const token=req.headers.cookie?.match(/(?:^|; *)hogar=([\w.-]+)/)?.[1]
  const cookie=(value,age)=>res.setHeader('Set-Cookie','hogar='+value+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age='+age)
  if(req.method!=='GET'&&(req.headers['x-hogar']!=='1'||req.headers['content-type']!=='application/json'))return send(403,{})
  try{
   let body={}
   if(req.method!=='GET'){
    const parts=[];let size=0
    for await(const c of req){size+=c.length;if(size>6000000)return send(413,{});parts.push(c)}
    try{body=JSON.parse(Buffer.concat(parts).toString())}catch{return send(400,{})}
   }
   const headers={apikey,'Content-Type':'application/json'}
   const call=(path,method,payload)=>request(base+path,{method,headers,body:JSON.stringify(payload),signal:AbortSignal.timeout(15000),redirect:'error'})
   if(route==='POST /login'){
    const r=await call('/auth/v1/token?grant_type=password','POST',{email:body.email,password:body.password})
    if(!r.ok)return send(r.status===429?429:401,{})
    const auth=await r.json()
    cookie(auth.access_token,auth.expires_in)
    return send(200,{})
   }
   if(route==='POST /logout'){cookie('',0);return send(200,{})}
   if(!token)return send(401,{})
   headers.Authorization='Bearer '+token
   let path='/rest/v1/hogar_caja?id=eq.1'
   const reading=route==='GET /caja'
   if(!reading&&!['PUT /caja','PUT /logo'].includes(route))return send(404,{})
   let payload
   if(!reading){
    if(!Number.isSafeInteger(body.revision))return send(400,{})
    path+='&revision=eq.'+body.revision+'&select=revision'
    headers.Prefer='return=representation'
    payload={revision:body.revision+1}
    if(route==='PUT /logo'){
     if(typeof body.logo!=='string'||!body.logo.startsWith('data:image/png;base64,iVBOR'))return send(400,{})
     payload.logo=body.logo
    }else{
     if(!Array.isArray(body.datos?.list)||!Number.isSafeInteger(body.datos.start))return send(400,{})
     payload.datos=body.datos
    }
   }
   const r=await call(path,reading?'GET':'PATCH',payload)
   if(!r.ok)return send(r.status===401?401:502,{})
   const [row]=await r.json()
   if(!row)return send(reading?403:409,{})
   return send(200,row)
  }catch{return send(502,{})}
 })
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)app().listen(Number(process.env.PORT||3000),'0.0.0.0')