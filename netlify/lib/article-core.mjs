import { getStore } from '@netlify/blobs'

export const STORE_NAME = 'articles'
export const TTL_MS = 24 * 60 * 60 * 1000
export const MAX_TITLE_LENGTH = 200
export const MAX_TEXT_LENGTH = 200_000

// Languages offered on the paste page. The value becomes the page's `lang`
// attribute, which Chrome uses to pick a voice for "Listen to this page".
export const LANGUAGES = {
  en: 'English',
  hi: 'Hindi',
  mr: 'Marathi',
  bn: 'Bengali',
  gu: 'Gujarati',
  ta: 'Tamil',
  te: 'Telugu',
  kn: 'Kannada',
  ml: 'Malayalam',
  ur: 'Urdu',
  es: 'Spanish',
  fr: 'French',
  de: 'German',
  it: 'Italian',
  pt: 'Portuguese',
  ja: 'Japanese',
  ko: 'Korean',
  zh: 'Chinese',
  ar: 'Arabic',
  ru: 'Russian',
}

const ID_PATTERN = /^[A-Za-z0-9_-]{22}$/

// Strong consistency so the article is readable immediately after the
// redirect that follows saving it.
export const articleStore = () => getStore({ name: STORE_NAME, consistency: 'strong' })

export const isValidId = (id) => typeof id === 'string' && ID_PATTERN.test(id)

export const createId = () => {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return Buffer.from(bytes).toString('base64url')
}

export const normalizeText = (value) =>
  String(value ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()

export const isExpired = (article, now = Date.now()) =>
  !article || typeof article.expiresAt !== 'number' || article.expiresAt <= now

export async function saveArticle({ title, text, lang }) {
  const cleanTitle = normalizeText(title).replace(/\s+/g, ' ').slice(0, MAX_TITLE_LENGTH)
  const cleanText = normalizeText(text)

  if (!cleanText) {
    throw new ValidationError('Please paste some text first.')
  }
  if (cleanText.length > MAX_TEXT_LENGTH) {
    throw new ValidationError(`The text is too long. The limit is ${MAX_TEXT_LENGTH.toLocaleString('en')} characters.`)
  }

  const now = Date.now()
  const article = {
    title: cleanTitle || deriveTitle(cleanText),
    text: cleanText,
    lang: Object.hasOwn(LANGUAGES, lang) ? lang : 'en',
    createdAt: now,
    expiresAt: now + TTL_MS,
  }

  const id = createId()
  await articleStore().setJSON(id, article)
  return { id, article }
}

export async function loadArticle(id) {
  if (!isValidId(id)) return { status: 'missing' }
  const article = await articleStore().get(id, { type: 'json' })
  if (!article) return { status: 'missing' }
  if (isExpired(article)) return { status: 'expired' }
  return { status: 'ok', article }
}

export class ValidationError extends Error {}

function deriveTitle(text) {
  const firstLine = text.split('\n').find((line) => line.trim()) ?? 'Article'
  const words = firstLine.trim().split(/\s+/).slice(0, 12).join(' ')
  return words.length < firstLine.trim().length ? `${words}…` : words
}
