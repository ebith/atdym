import assert from 'node:assert/strict'
import { test } from 'node:test'
import app from '../src/server'

type Row = { id: number; user: string; title: string; url: string }

type FakeOptions = { rows?: Row[]; count?: number; allow?: boolean }

const makeEnv = (options: FakeOptions = {}) => {
  const queries: { sql: string; params: unknown[] }[] = []
  const keys: string[] = []
  const db = {
    prepare(sql: string) {
      return {
        bind(...params: unknown[]) {
          queries.push({ sql, params })
          return {
            all: async () => ({ results: options.rows ?? [] }),
            run: async () => ({ success: true }),
            first: async () => options.count ?? 1,
          }
        },
      }
    },
  }
  const rateLimiter = {
    limit: async ({ key }: { key: string }) => {
      keys.push(key)
      return { success: options.allow ?? true }
    },
  }
  return { env: { DB: db, RATE_LIMITER: rateLimiter } as any, queries, keys }
}

const lowerUser = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'
const upperUser = lowerUser.toUpperCase()

const postJson = (body: unknown, headers: Record<string, string> = {}) => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...headers },
  body: JSON.stringify(body),
})

test('handles CORS preflight without touching the rate limiter or database', async () => {
  const { env, queries, keys } = makeEnv()
  for (const path of ['/add', '/remove']) {
    const res = await app.request(
      path,
      {
        method: 'OPTIONS',
        headers: {
          Origin: 'https://example.com',
          'Access-Control-Request-Method': 'POST',
          'Access-Control-Request-Headers': 'content-type',
        },
      },
      env,
    )
    assert.equal(res.status, 204)
    assert.equal(res.headers.get('access-control-allow-origin'), '*')
    assert.equal(res.headers.get('access-control-allow-headers'), 'content-type')
  }
  assert.deepEqual(keys, [])
  assert.equal(queries.length, 0)
})

test('rejects rate-limited requests with CORS and does not touch the database', async () => {
  const { env, queries, keys } = makeEnv({ allow: false })
  const res = await app.request(
    '/add',
    postJson({}, { Origin: 'https://example.com', 'CF-Connecting-IP': '203.0.113.9' }),
    env,
  )
  assert.equal(res.status, 429)
  assert.equal(res.headers.get('retry-after'), '60')
  assert.equal(res.headers.get('access-control-allow-origin'), '*')
  assert.deepEqual(keys, ['add:203.0.113.9'])
  assert.equal(queries.length, 0)
})

test('sets security headers on HTML responses', async () => {
  const { env } = makeEnv()
  const welcome = await app.request('http://example.test/', {}, env)
  assert.equal(welcome.status, 200)
  assert.equal(welcome.headers.get('referrer-policy'), 'no-referrer')
  assert.ok(welcome.headers.get('content-security-policy')?.includes("script-src 'self'"))

  const page = await app.request(`http://example.test/${lowerUser}`, {}, env)
  assert.equal(page.status, 200)
  assert.equal(page.headers.get('referrer-policy'), 'no-referrer')
  assert.equal(page.headers.get('cache-control'), 'no-store')
  assert.ok(page.headers.get('content-security-policy')?.includes("style-src 'self'"))
})

test('sets the page language and a viewport for mobile', async () => {
  const { env } = makeEnv()
  const welcome = await app.request('http://example.test/', {}, env)
  const welcomeHtml = await welcome.text()
  assert.ok(welcomeHtml.includes('<html lang="ja">'))
  assert.ok(welcomeHtml.includes('name="viewport"'))

  const page = await app.request(`http://example.test/${lowerUser}`, {}, env)
  const pageHtml = await page.text()
  assert.ok(pageHtml.includes('<html lang="ja">'))
  assert.ok(pageHtml.includes('name="viewport"'))
})

test('normalizes uppercase UUIDs for add and remove', async () => {
  const { env, queries } = makeEnv({ count: 1 })
  const addRes = await app.request(
    '/add',
    postJson({ user: upperUser, url: 'https://example.com/a', title: 'T' }),
    env,
  )
  assert.equal(addRes.status, 200)
  assert.deepEqual(queries[0].params, [lowerUser, 'T', 'https://example.com/a'])

  queries.length = 0
  const removeRes = await app.request('/remove', postJson({ user: upperUser, id: 7 }), env)
  assert.equal(removeRes.status, 200)
  assert.deepEqual(queries[0].params, [7, lowerUser])
})

test('rejects non-integer or non-positive ids', async () => {
  const { env, queries } = makeEnv()
  for (const id of [1.5, '', 0, -1]) {
    const res = await app.request('/remove', postJson({ user: lowerUser, id }), env)
    assert.equal(res.status, 400)
  }
  assert.equal(queries.length, 0)
})

test('redirects uppercase UUID page URLs to lowercase while keeping the query', async () => {
  const { env, queries } = makeEnv()
  const res = await app.request(`http://example.test/${upperUser}?foo=bar&extra=baz`, {}, env)
  assert.equal(res.status, 301)
  assert.equal(res.headers.get('location'), `/${lowerUser}?foo=bar&extra=baz`)
  assert.equal(queries.length, 0)
})

test('rejects URLs longer than 512 characters and accepts 512 characters', async () => {
  const { env, queries } = makeEnv()
  const url512 = 'https://example.com/' + 'a'.repeat(492)
  const res = await app.request('/add', postJson({ user: lowerUser, url: url512 + 'a', title: 'too long' }), env)
  assert.equal(res.status, 400)
  assert.equal(queries.length, 0)

  const okRes = await app.request('/add', postJson({ user: lowerUser, url: url512, title: 'max' }), env)
  assert.equal(okRes.status, 200)
  assert.equal(queries[0].params[2], url512)
})

test('truncates long titles without splitting multi-unit characters', async () => {
  const { env, queries } = makeEnv()
  const title = 'a'.repeat(127) + '😀' + 'b'
  const res = await app.request(
    '/add',
    postJson({ user: lowerUser, url: 'https://example.com/boundary', title }),
    env,
  )
  assert.equal(res.status, 200)
  const saved = queries[0].params[1] as string
  assert.equal(saved, 'a'.repeat(127) + '😀')
  assert.equal(Array.from(saved).length, 128)
})

test('escapes titles in the server-rendered props and markup', async () => {
  const title = '</script><script>alert(1)</script>'
  const { env } = makeEnv({
    rows: [{ id: 1, user: lowerUser, title, url: 'https://example.com/' }],
  })
  const res = await app.request(`http://example.test/${lowerUser}`, {}, env)
  assert.equal(res.status, 200)
  const body = await res.text()
  assert.ok(body.includes('\\u003c/script'))
  assert.ok(!body.includes(title))
  assert.ok(body.includes('&lt;/script>&lt;script>alert(1)&lt;/script>'))
})

test('renders footer links and the bookmarklet origin on the server', async () => {
  const { env } = makeEnv()
  const res = await app.request(`http://atdym.example/${lowerUser}`, {}, env)
  assert.equal(res.status, 200)
  const body = await res.text()
  assert.ok(!body.includes('共有向けURL'))
  assert.ok(!body.includes('タイトル付き'))
  assert.ok(!body.includes('mode=share'))
  assert.ok(!body.includes('style="grid-auto-flow'))
  assert.ok(body.includes('href="javascript:'))
  assert.ok(body.includes('http://atdym.example/add'))
  assert.ok(!body.includes('https://atdym.feelmy.net/add'))
})

test('ignores the legacy title query parameter', async () => {
  const { env } = makeEnv()
  const res = await app.request(`http://atdym.example/${lowerUser}?title=foo`, {}, env)
  assert.equal(res.status, 200)
  const body = await res.text()
  assert.ok(body.includes('<title>Atdym</title>'))
})
