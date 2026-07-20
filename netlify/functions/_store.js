// En desarrollo local (LOCAL_DEV=1) usamos un archivo JSON propio.
// Cuando está desplegado en Netlify, usa Netlify Blobs automáticamente.
export async function getStoreAdapter(name) {
    if (process.env.LOCAL_DEV === '1') {
        const { getStore } = await import('../../local-dev/localStore.mjs')
        return getStore(name)
    }
    const { getStore } = await import('@netlify/blobs')
    return getStore(name)
}
