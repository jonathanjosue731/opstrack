import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const page = readFileSync(new URL('index.html', import.meta.url))
const assets = ['Aurora / Generador BB', 'Aurora / Winche de proa', 'Austral / Azimutal EB']

export function app(file: string) {
  const db = new DatabaseSync(file)
  db.exec(`CREATE TABLE IF NOT EXISTS incidents (
    id INTEGER PRIMARY KEY, asset TEXT NOT NULL, title TEXT NOT NULL,
    priority TEXT NOT NULL, created TEXT DEFAULT CURRENT_TIMESTAMP,
    resolution TEXT, closed TEXT)`)
  const insert = db.prepare('INSERT INTO incidents(asset,title,priority) VALUES(?,?,?)')
  if (!db.prepare('SELECT id FROM incidents LIMIT 1').get()) {
    insert.run(assets[0], 'Alarma de sincronismo durante la prueba', 'Alta')
    insert.run(assets[1], 'Lectura intermitente de tensión', 'Media')
    insert.run(assets[2], 'Indicación de ángulo inestable', 'Alta')
  }
  const server = createServer(async (req,res) => {
    const send = (code:number, value:unknown) => {
      res.writeHead(code, {'Content-Type':'application/json', 'Cache-Control':'no-store'})
      res.end(JSON.stringify(value))
    }
    try {
      const path = req.url || ''
      if (req.method === 'GET') {
        if (path === '/') {
          res.writeHead(200, {'Content-Type':'text/html; charset=utf-8'})
          return res.end(page)
        }
        if (path === '/health') {
          db.prepare('SELECT id FROM incidents LIMIT 1').get()
          return send(200,{status:'ok',version:'0.1.0'})
        }
        if (path === '/api/incidents') return send(200,{
          assets, items:db.prepare('SELECT * FROM incidents ORDER BY id DESC').all()
        })
      }
      const match = path.match(/^\/api\/incidents\/(\d+)\/close$/)
      if (req.method !== 'POST' || (!match && path !== '/api/incidents')) return send(404,{error:'Ruta desconocida'})
      if (req.headers['content-type']?.split(';')[0] !== 'application/json') return send(415,{error:'Se requiere JSON'})
      let body = ''
      req.setEncoding('utf8')
      for await (const chunk of req) {
        body += chunk
        if (body.length > 4096) return send(413,{error:'Solicitud demasiado larga'})
      }
      const data = JSON.parse(body)
      const note = match ? data?.resolution : data?.title
      if (typeof note !== 'string' || note.trim().length < 5 || note.length > 180)
        return send(400,{error:'Escribe entre 5 y 180 caracteres.'})
      if (match) {
        const id = Number(match[1])
        if (!db.prepare('SELECT id FROM incidents WHERE id=?').get(id)) return send(404,{error:'Incidencia inexistente'})
        const result = db.prepare('UPDATE incidents SET resolution=?, closed=CURRENT_TIMESTAMP WHERE id=? AND closed IS NULL').run(note.trim(),id)
        return result.changes ? send(200,{id}) : send(409,{error:'Incidencia ya cerrada'})
      }
      if (!assets.includes(data.asset) || !['Alta','Media','Baja'].includes(data.priority))
        return send(400,{error:'Equipo o prioridad inválidos'})
      return send(201,{id:insert.run(data.asset,note.trim(),data.priority).lastInsertRowid})
    } catch (e) {
      if (e instanceof SyntaxError) return send(400,{error:'JSON inválido'})
      console.error(e)
      send(500,{error:'Error interno'})
    }
  })
  server.on('close',()=>db.close())
  return server
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  mkdirSync('data',{recursive:true})
  const server = app('data/ops.db')
  server.listen(3000,process.env.HOST || '127.0.0.1',()=>console.log('OpsTrack http://127.0.0.1:3000'))
  process.on('SIGTERM',()=>server.close())
}
