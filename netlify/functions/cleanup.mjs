import { articleStore, isExpired } from '../lib/article-core.mjs'

// Runs hourly and permanently removes articles older than 24 hours.
// Expired links are already rejected when opened; this frees the storage.
export default async () => {
  const store = articleStore()
  const now = Date.now()
  let checked = 0
  let removed = 0

  for await (const page of store.list({ paginate: true })) {
    for (const { key } of page.blobs) {
      checked++
      try {
        const article = await store.get(key, { type: 'json' })
        if (isExpired(article, now)) {
          await store.delete(key)
          removed++
        }
      } catch (error) {
        console.error(`Cleanup failed for ${key}:`, error)
      }
    }
  }

  console.log(`Cleanup checked ${checked} articles and removed ${removed}.`)
}

export const config = {
  schedule: '@hourly',
}
