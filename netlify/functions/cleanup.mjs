import { getStore } from "@netlify/blobs";

const STORE_NAME = "text2listen-articles";

export default async function cleanupExpiredArticles() {
  const store = getStore({ name: STORE_NAME, consistency: "strong" });
  const now = Date.now();
  let deleted = 0;

  for await (const page of store.list({ paginate: true })) {
    for (const blob of page.blobs) {
      const record = await store.get(blob.key, { type: "json" });
      if (!record || !Number.isFinite(record.expiresAt) || now >= record.expiresAt) {
        await store.delete(blob.key);
        deleted += 1;
      }
    }
  }

  console.log(`Text2Listen cleanup removed ${deleted} expired entries.`);
  return new Response(`Removed ${deleted} expired entries.`);
}

export const config = {
  schedule: "@hourly"
};
