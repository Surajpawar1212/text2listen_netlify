// Builds the complete article HTML that is sent in the initial server
// response. The markup is deliberately plain and semantic (one <article>,
// one <h1>, real <p> paragraphs, a correct `lang`) because Chrome's
// "Listen to this page" and Reading mode only appear when Chrome's own
// readability detection decides the page is an article.

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const jsonForScript = (value) => JSON.stringify(value).replace(/</g, '\\u003c')

export function toParagraphs(text) {
  // Prefer blank-line separated paragraphs. If the text has none, treat each
  // line as its own paragraph.
  const blocks = /\n\s*\n/.test(text) ? text.split(/\n\s*\n+/) : text.split('\n')
  return blocks.map((block) => block.replace(/\s*\n\s*/g, ' ').replace(/[ \t]+/g, ' ').trim()).filter(Boolean)
}

const countWords = (text) => (text.match(/\S+/g) ?? []).length

const STYLES = `
  :root { color-scheme: light dark; --bg:#fbfaf7; --fg:#1d1b18; --muted:#6b665e; --rule:#e4e0d8; --accent:#2f5d50; }
  @media (prefers-color-scheme: dark) { :root { --bg:#151513; --fg:#ebe8e1; --muted:#a29d93; --rule:#2e2d29; --accent:#8cc2b0; } }
  * { box-sizing: border-box; }
  html { -webkit-text-size-adjust: 100%; }
  body { margin:0; background:var(--bg); color:var(--fg); font: 1.125rem/1.7 Georgia, "Iowan Old Style", "Noto Serif", serif; }
  .site { max-width: 42rem; margin: 0 auto; padding: 1rem 1.25rem; display:flex; justify-content:space-between; align-items:center; font: 600 .875rem/1.2 system-ui, sans-serif; }
  .site a { color: var(--accent); text-decoration: none; }
  main { max-width: 42rem; margin: 0 auto; padding: 0 1.25rem 4rem; }
  h1 { font-size: clamp(1.75rem, 5vw, 2.5rem); line-height: 1.2; margin: 1.5rem 0 .75rem; }
  .meta { color: var(--muted); font: .875rem/1.4 system-ui, sans-serif; margin: 0 0 2rem; padding-bottom: 1.25rem; border-bottom: 1px solid var(--rule); }
  article p { margin: 0 0 1.25em; overflow-wrap: anywhere; }
  .notice { max-width: 32rem; margin: 15vh auto; padding: 0 1.25rem; font-family: system-ui, sans-serif; }
  .notice a { color: var(--accent); }
`

export function renderArticlePage({ article, url, siteName = 'Text2Listen' }) {
  const paragraphs = toParagraphs(article.text)
  const words = countWords(article.text)
  const minutes = Math.max(1, Math.round(words / 200))
  const created = new Date(article.createdAt).toISOString()
  const expires = new Date(article.expiresAt)
  const description = paragraphs[0]?.slice(0, 200) ?? ''

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title.slice(0, 110),
    inLanguage: article.lang,
    datePublished: created,
    wordCount: words,
    mainEntityOfPage: url,
  }

  return `<!doctype html>
<html lang="${escapeHtml(article.lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(article.title)}</title>
<meta name="description" content="${escapeHtml(description)}">
<link rel="canonical" href="${escapeHtml(url)}">
<meta property="og:type" content="article">
<meta property="og:title" content="${escapeHtml(article.title)}">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:url" content="${escapeHtml(url)}">
<meta property="og:site_name" content="${escapeHtml(siteName)}">
<meta property="article:published_time" content="${created}">
<script type="application/ld+json">${jsonForScript(structuredData)}</script>
<style>${STYLES}</style>
</head>
<body>
<header class="site"><a href="/paste.html">${escapeHtml(siteName)}</a><a href="/paste.html">New text</a></header>
<main>
<article>
<h1>${escapeHtml(article.title)}</h1>
<p class="meta">${words.toLocaleString('en')} words · about ${minutes} min · <time datetime="${created}">${created.slice(0, 10)}</time> · link expires <time datetime="${expires.toISOString()}">${expires.toUTCString().replace(' GMT', ' UTC')}</time></p>
${paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('\n')}
</article>
</main>
</body>
</html>`
}

export function renderNoticePage({ title, message, status }) {
  return new Response(
    `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${escapeHtml(title)}</title>
<style>${STYLES}</style>
</head>
<body>
<div class="notice">
<h1>${escapeHtml(title)}</h1>
<p>${escapeHtml(message)}</p>
<p><a href="/paste.html">Paste new text</a></p>
</div>
</body>
</html>`,
    { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } },
  )
}
