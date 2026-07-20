// Reemplazo local de Netlify Blobs para poder previsualizar el proyecto
// sin ninguna cuenta ni vínculo con Netlify. Guarda todo en local-dev/data.json.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_FILE = path.join(__dirname, 'data.json')

function loadData() {
    try {
        return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'))
    } catch {
        return {}
    }
}

function saveData(data) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2))
}

export function getStore(name) {
    return {
        async get(key, opts) {
            const data = loadData()
            const scoped = data[name] || {}
            const value = scoped[key]
            if (value === undefined) return null
            if (opts && opts.type === 'json') return value
            return typeof value === 'string' ? value : JSON.stringify(value)
        },
        async setJSON(key, value) {
            const data = loadData()
            if (!data[name]) data[name] = {}
            data[name][key] = value
            saveData(data)
        },
        async set(key, value) {
            const data = loadData()
            if (!data[name]) data[name] = {}
            data[name][key] = value
            saveData(data)
        },
        async delete(key) {
            const data = loadData()
            if (data[name]) delete data[name][key]
            saveData(data)
        }
    }
}
