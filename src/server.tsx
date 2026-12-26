import { Hono, type MiddlewareHandler } from 'hono'
import { cors } from 'hono/cors'
import { z } from 'zod'
import { zValidator } from '@hono/zod-validator'
import { renderToString } from 'preact-render-to-string'
import App from './App'
import Html from './Html'
import type { ListItem } from './List'
import Welcome from './Welcome'

interface Env {
  DB: D1Database
  RATE_LIMITER: RateLimit
}

const userId = z.uuidv4().transform((value) => value.toLowerCase())

const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
].join('; ')

const app = new Hono<{ Bindings: Env }>()
const corsForApi = cors({ origin: '*' })
app.use('/add', corsForApi)
app.use('/remove', corsForApi)

const rateLimit = (endpoint: string): MiddlewareHandler<{ Bindings: Env }> => {
  return async (c, next) => {
    const ip = c.req.header('cf-connecting-ip') ?? 'unknown'
    const { success } = await c.env.RATE_LIMITER.limit({ key: `${endpoint}:${ip}` })
    if (!success) {
      return c.text('Too Many Requests', 429, { 'Retry-After': '60' })
    }
    await next()
  }
}
app.use('/add', rateLimit('add'))
app.use('/remove', rateLimit('remove'))

app.get('/', async (c) => {
  const content = renderToString(<Welcome id={crypto.randomUUID()} />)
  return c.html('<!DOCTYPE html>' + content, 200, {
    'Content-Security-Policy': contentSecurityPolicy,
    'Referrer-Policy': 'no-referrer',
  })
})

app.get('/:user{[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}}', async (c) => {
  const { user } = c.req.param()
  const normalizedUser = user.toLowerCase()
  if (user !== normalizedUser) {
    const { search } = new URL(c.req.url)
    return c.redirect(`/${normalizedUser}${search}`, 301)
  }
  const { origin } = new URL(c.req.url)

  const { results } = await c.env.DB.prepare(
    `SELECT id, user, title, url FROM atdym WHERE user = ? ORDER BY id DESC LIMIT 100 ;`,
  )
    .bind(user)
    .all<ListItem>()
  const content = renderToString(
    <Html>
      <App list={results} user={user} origin={origin} />
    </Html>,
  )

  return c.html('<!DOCTYPE html>' + content, 200, {
    'Content-Security-Policy': contentSecurityPolicy,
    'Referrer-Policy': 'no-referrer',
    'Cache-Control': 'no-store',
  })
})

app.post(
  '/add',
  zValidator('json', z.object({ user: userId, url: z.httpUrl().max(512), title: z.string().optional() })),
  async (c) => {
    const { user, title, url } = await c.req.valid('json')
    await c.env.DB.prepare(`INSERT INTO atdym(user, title, url) VALUES(?, ?, ?);`)
      .bind(user, title ? Array.from(title).slice(0, 128).join('') : '', url)
      .run()
    const count = (await c.env.DB.prepare(`SELECT COUNT(*) AS count FROM atdym WHERE user = ?;`)
      .bind(user)
      .first('count')) as number
    if (count > 1000) {
      await c.env.DB.prepare(
        `DELETE FROM atdym WHERE id IN (SELECT id FROM atdym WHERE user = ? ORDER BY id DESC LIMIT -1 OFFSET 1000);`,
      )
        .bind(user)
        .run()
    }
    return c.body('Added')
  },
)

app.post(
  '/remove',
  zValidator('json', z.object({ user: userId, id: z.coerce.number().int().positive() })),
  async (c) => {
    const { id, user } = await c.req.valid('json')
    await c.env.DB.prepare(`DELETE FROM atdym WHERE id = ? and user =?;`).bind(id, user).run()
    return c.body('Removed')
  },
)

export default app
