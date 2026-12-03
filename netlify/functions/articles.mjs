import {
  LANGUAGES,
  ValidationError,
  articleStore,
  loadArticle,
  saveArticle,
} from '../lib/article-core.mjs'
import { renderArticlePage, renderNoticePage } from '../lib/article-render.mjs'

export default async (req, context) => {
  const url = new URL(req.url)

  try {
    if (url.pathname === '/api/health') return await health()
    if (url.pathname === '/api/languages') return Response.json(LANGUAGES)
    if (url.pathname === '/api/articles') return await create(req, url)
    if (url.pathname.startsWith('/read/')) return await read(req, url, context)
  } catch (error) {
    console.error('Text2Listen error:', error)
    if (url.pathname.startsWith('/read/')) {
      return renderNoticePage({ title: 'Something went wrong', message: 'The article could not be loaded. Please try again.', status: 500 })
    }
    return Response.json({ ok: false, error: 'Internal error' }, { status: 500 })
  }

  return new Response('Not found', { status: 404 })
}

async function health() {
  await articleStore().get('__health-check__')
  return Response.json({ ok: true, service: 'Text2Listen', storage: 'available' }, { headers: { 'cache-control': 'no-store' } })
}

async function create(req, url) {
  if (req.method !== 'POST') {
    return Response.json({ ok: false, error: 'Use POST' }, { status: 405, headers: { allow: 'POST' } })
  }

  const contentType = req.headers.get('content-type') ?? ''
  const wantsJson = contentType.includes('application/json')
  let input

  try {
    if (wantsJson) {
      input = await req.json()
    } else {
      const form = await req.formData()
      input = { title: form.get('title'), text: form.get('text'), lang: form.get('lang') }
    }
  } catch {
    return reply(wantsJson, 400, 'The request could not be read.')
  }

  try {
    const { id } = await saveArticle(input ?? {})
    const location = `/read/${id}`
    if (wantsJson) {
      return Response.json({ ok: true, id, url: new URL(location, url.origin).href }, { status: 201 })
    }
    return new Response(null, { status: 303, headers: { location, 'cache-control': 'no-store' } })
  } catch (error) {
    if (error instanceof ValidationError) return reply(wantsJson, 400, error.message)
    throw error
  }
}

async function read(req, url, context) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return new Response('Method not allowed', { status: 405, headers: { allow: 'GET, HEAD' } })
  }

  const id = context.params?.id ?? url.pathname.slice('/read/'.length).replace(/\/$/, '')
  const result = await loadArticle(id)

  if (result.status === 'expired') {
    return renderNoticePage({ title: 'This link has expired', message: 'Articles are kept for 24 hours. Paste the text again to get a new link.', status: 410 })
  }
  if (result.status !== 'ok') {
    return renderNoticePage({ title: 'Article not found', message: 'Check that you copied the complete link.', status: 404 })
  }

  const canonical = new URL(`/read/${id}`, url.origin).href
  const html = renderArticlePage({ article: result.article, url: canonical })

  return new Response(req.method === 'HEAD' ? null : html, {
    status: 200,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'content-language': result.article.lang,
      'cache-control': 'public, max-age=0, must-revalidate',
      'referrer-policy': 'no-referrer',
      'x-content-type-options': 'nosniff',
    },
  })
}

function reply(wantsJson, status, message) {
  if (wantsJson) return Response.json({ ok: false, error: message }, { status })
  return renderNoticePage({ title: 'Could not create the article', message, status })
}

export const config = {
  path: ['/api/health', '/api/languages', '/api/articles', '/read/:id'],
}
