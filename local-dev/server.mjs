// Servidor local para previsualizar el proyecto SIN vincular nada a Netlify.
// Corre la misma función que después se despliega (netlify/functions/api.js),
// pero guardando los datos en local-dev/data.json en tu disco.

import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = 8787

// Carga simple de variables desde el archivo .env (sin depender de librerías externas)
function loadEnv() {
    const envPath = path.join(__dirname, '..', '.env')
    if (!fs.existsSync(envPath)) {
        console.warn('\n  ⚠ No encontré un archivo .env en la raíz del proyecto.')
        console.warn('    Copiá .env.example a .env y definí ADMIN_PASSWORD antes de continuar.\n')
        return
    }
    const lines = fs.readFileSync(envPath, 'utf-8').split('\n')
    for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed || trimmed.startsWith('#')) continue
        const idx = trimmed.indexOf('=')
        if (idx === -1) continue
        const key = trimmed.slice(0, idx).trim()
        const value = trimmed.slice(idx + 1).trim()
        if (!process.env[key]) process.env[key] = value
    }
}

loadEnv()
process.env.LOCAL_DEV = '1'

const { default: handler } = await import('../netlify/functions/api.js')

const server = http.createServer(async (req, res) => {
    try {
        const chunks = []
        for await (const chunk of req) chunks.push(chunk)
        const body = chunks.length ? Buffer.concat(chunks) : undefined

        const headers = {}
        for (const [key, value] of Object.entries(req.headers)) {
            headers[key] = Array.isArray(value) ? value.join(', ') : value
        }

        const webReq = new Request(`http://localhost:${PORT}${req.url}`, {
            method: req.method,
            headers,
            body: (req.method === 'GET' || req.method === 'HEAD') ? undefined : body
        })

        const webRes = await handler(webReq, {})
        res.statusCode = webRes.status
        webRes.headers.forEach((value, key) => res.setHeader(key, value))
        res.end(await webRes.text())
    } catch (err) {
        console.error(err)
        res.statusCode = 500
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ error: err.message }))
    }
})

server.listen(PORT, () => {
    console.log(`\n  ✓ API local corriendo en http://localhost:${PORT} — sin Netlify, sin cuentas.`)
    console.log(`    Los datos se guardan en local-dev/data.json\n`)
})
