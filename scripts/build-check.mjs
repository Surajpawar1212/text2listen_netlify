// Fails the build early, with a clear message, if any project file is missing
// (for example when a folder was skipped during a GitHub web upload).
import { existsSync } from 'node:fs'

const required = [
  'public/index.html',
  'public/paste.html',
  'netlify/functions/articles.mjs',
  'netlify/functions/cleanup.mjs',
  'netlify/lib/article-core.mjs',
  'netlify/lib/article-render.mjs',
]

const missing = required.filter((file) => !existsSync(file))

if (missing.length) {
  console.error('Text2Listen build check failed. These files are missing from the repository:')
  for (const file of missing) console.error(`  - ${file}`)
  console.error('Upload the missing folders to GitHub at the repository root and deploy again.')
  process.exit(1)
}

console.log(`Text2Listen build check passed (${required.length} files present).`)
