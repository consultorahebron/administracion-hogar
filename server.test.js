import test from 'node:test'
import assert from 'node:assert/strict'
import {app} from './server.js'
import {readFileSync} from 'node:fs'
import {Script} from 'node:vm'

test('Plantilla sin fotos privadas ni registros locales',()=>{
 const html=readFileSync('public/index.html','utf8')
 new Script(html.split('<script>')[1].split('</script>')[0])
 assert.doesNotMatch(html,/localStorage|base64,.{500}|service_role|sb_secret_/)
 for(const id of html.matchAll(/get\('([\w-]+)'\)/g))assert.ok(new RegExp('id="?'+id[1]+'(?:[\\s>"])').test(html),id[1])
})
test('Sesión, aislamiento y conflictos de guardado',async t=>{
 let row={revision:0,datos:{start:0,list:[],extra:[]}}
 const server=app({SUPABASE_URL:'https://demo.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test'},async(url,options)=>{
  if(url.includes('/auth/'))return Response.json({access_token:'test',expires_in:3600})
  assert.equal(options.headers.Authorization,'Bearer test')
  if(options.method==='PATCH'){
   if(!url.includes('&revision=eq.'+row.revision+'&'))return Response.json([])
   row={...row,...JSON.parse(options.body)}
  }
  return Response.json([row])
 })
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 t.after(()=>server.close())
 const base='http://127.0.0.1:'+server.address().port
 const headers={'Content-Type':'application/json','X-Hogar':'1'}
 const call=(path,method='GET',body)=>fetch(base+path,{method,headers,body:JSON.stringify(body)})
 assert.equal((await call('/health')).status,200)
 assert.equal((await call('/caja')).status,401)
 const login=await call('/login','POST',{email:'a@example.com',password:'test'})
 const cookie=login.headers.get('set-cookie')
 assert.match(cookie,/HttpOnly; Secure; SameSite=Strict/)
 headers.cookie=cookie.split(';')[0]
 const payload={datos:{start:500,list:[{n:250}],extra:[]},revision:0}
 assert.equal((await call('/caja','PUT',payload)).status,200)
 assert.equal((await call('/caja','PUT',payload)).status,409)
 assert.equal((await (await call('/caja')).json()).datos.start,500)
 assert.equal((await call('/logo','PUT',{revision:1,logo:'data:image/png;base64,iVBORtest'})).status,200)
 assert.equal((await (await call('/caja')).json()).revision,2)
 assert.equal((await call('/.env')).status,404)
 assert.equal((await call('/logout','POST',{})).status,200)
})
test('Prueba anónima aislada del almacenamiento familiar',async t=>{
 const server=app({DEMO_MODE:'true',SUPABASE_URL:'https://demo.supabase.co',SUPABASE_PUBLISHABLE_KEY:'sb_publishable_test'})
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 t.after(()=>server.close())
 const base='http://127.0.0.1:'+server.address().port
 assert.equal((await fetch(base+'/health')).status,200)
 assert.match(await (await fetch(base)).text(),/const demo=true/)
 assert.equal((await fetch(base+'/caja')).status,404)
})

test('Emblema del encabezado y del reporte PNG',async t=>{
 const server=app({DEMO_MODE:'true'})
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 t.after(()=>server.close())
 const base='http://127.0.0.1:'+server.address().port
 const html=await (await fetch(base)).text()
 assert.ok(html.includes('Elegir logo familiar'))
 assert.ok(html.includes("ctx.drawImage(get('familyLogo')"))
 const path=html.match(/id=familyLogo[^>]+src="([^"]+)"/)[1]
 const response=await fetch(base+path)
 assert.equal(response.status,200)
 assert.equal(response.headers.get('content-type'),'image/svg+xml')
 assert.deepEqual(Buffer.from(await response.arrayBuffer()),readFileSync('public'+path))
})
