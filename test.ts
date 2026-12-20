import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { app } from './server.ts'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('Maintenance API',async t=>{
  const dir = mkdtempSync(join(tmpdir(),'ops-'))
  const start = async ()=>{
    const s = app(join(dir,'test.db'))
    s.listen(0,'127.0.0.1')
    await once(s,'listening')
    return s
  }
  let server=await start()
  const stop=async()=>{server.close(); await once(server,'close')}
  t.after(async()=>{await stop();rmSync(dir,{recursive:true})})
  const request=(path:string,data?:object)=>fetch('http://127.0.0.1:'+server.address().port+path,
    data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})
  const api='/api/incidents'
  const record={asset:'Aurora / Generador BB',title:'Sin comunicación',priority:'Alta'}
  await t.test('health',async()=>assert.equal((await (await request('/health')).json()).status,'ok'))
  await t.test('reject invalid priority',async()=>assert.equal((await request(api,{...record,priority:'X'})).status,400))
  const result=await request(api,record)
  await t.test('create incident',async()=>assert.equal(result.status,201))
  const {id}=await result.json()
  const close=api+'/'+id+'/close'
  const note={resolution:'Se restableció la comunicación'}
  await t.test('require resolution',async()=>assert.equal((await request(close,{})).status,400))
  await t.test('close once',async()=>assert.equal((await request(close,note)).status,200))
  await t.test('reject duplicate closure',async()=>assert.equal((await request(close,note)).status,409))
  await t.test('persist after restart',async()=>{
    await stop()
    server=await start()
    const {items}=await (await request(api)).json()
    assert.equal(items.find(i=>i.id===id).resolution,note.resolution)
  })
})
