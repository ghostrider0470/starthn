import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { secureHeaders } from 'hono/secure-headers'
import handler, { createServerEntry } from '@tanstack/react-start/server-entry'
import { handleD1Route } from './server/db/api-routes'
import { handleAdminRoute } from './server/db/admin-routes'
import { handleAuthRoute } from './server/routes/auth'
import { handleProfileRoute } from './server/routes/profile'
import { handleUploadRoute } from './server/routes/upload'
import { setD1 } from './server/d1-context'
import { setAssets } from './server/assets-context'
import { handleImageRequest } from './server/image-handler'
import { handleHealth } from './server/health'
import { handleSitemap } from './server/sitemap'
import { isHackSpam } from './server/spam-guard'
import {
  hasStrayBraces,
  resolveRouteTemplatePath,
} from './server/route-template-guard'
import { redirectOrigin, resolveCanonicalRequest } from './server/canonical-url'
import {
  HTML_CACHE_CONTROL,
  deploymentIdFrom,
  htmlCacheKey,
  htmlCacheKeyUrl,
  isHtmlCacheable,
  withHtmlAccept,
} from './server/html-cache'
import { withSecurityHeaders } from './server/security-headers'
import type { Bindings, ImageWriteMessage } from './server/bindings'
import { handleR2WriteQueue } from './server/r2-queue-consumer'
import {
  getD1PrimaryMissingBindings,
  isD1PrimaryEnabled,
} from './server/d1-primary-routing'

const app = new Hono<{ Bindings: Bindings }>()

// ─── Hacked-spam URL tombstoning (MUST be first) ───────────
// A prior compromise injected ~1.19M spam URLs (/items/… and locale-prefixed
// letter+digit IDs like /en-US/B471837416). Today the locale router 307s them
// and they land on a soft-404 that returns HTTP 200 — which keeps them in
// Google's index. Return 410 Gone instead: the strongest "permanently deleted"
// signal, so Google deindexes fastest and stops re-crawling soonest.
//
// This guard MUST run before every other middleware/route — Hono executes in
// registration order and the first Response wins, so placing it here ensures it
// beats the canonical-URL redirects and the SSR locale router. Matchers live in
// ./server/spam-guard (unit-tested against real routes to prevent false 410s).
app.use('*', async (c, next) => {
  if (isHackSpam(new URL(c.req.url).pathname)) {
    return new Response('410 Gone', {
      status: 410,
      headers: {
        'content-type': 'text/plain; charset=utf-8',
        'cache-control': 'no-store',
      },
    })
  }
  return next()
})

// ─── Leaked route-template URLs ────────────────────────────
// "/{-$locale}/terms" loops forever in the SSR router (Search Console
// "Redirect error"). Send them straight to the real page instead.
app.use('*', async (c, next) => {
  const url = new URL(c.req.url)
  const target = resolveRouteTemplatePath(url.pathname)
  if (target) {
    // Absolute www URL, so an apex request also lands in one hop.
    return c.redirect(`${redirectOrigin(url)}${target}${url.search}`, 301)
  }
  if (hasStrayBraces(url.pathname)) {
    return new Response('404 Not Found', {
      status: 404,
      headers: {
        'content-type': 'text/plain; charset=utf-8',
        'cache-control': 'no-store',
        'x-robots-tag': 'noindex',
      },
    })
  }
  return next()
})

// ─── Constants ─────────────────────────────────────────────
const ALLOWED_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:4173',
  'http://localhost:5173',
  'https://starthn.ba',
  'https://www.starthn.ba',
]

function getApiOrigin(env: Bindings): string {
  return env?.API_ORIGIN || 'https://starthn-func-prod.azurewebsites.net'
}

// ─── Middleware ─────────────────────────────────────────────

// ─── Canonical URL: one 301, or a real 404 ─────────────────
// Host (apex → www), repeated/trailing slashes, locale aliases ("/en",
// "/BS-BA"), old WordPress URLs (./server/legacy-redirects), and letter case
// are all fixed in ONE absolute 301 — no 307 trailing-slash hops, no chain
// through the homepage. Prefix-less paths that are not a route get a noindex
// 404 here instead of being redirected into a soft 404. Rules and tests live in
// ./server/canonical-url.
const NOT_FOUND_HTML =
  '<!doctype html><html lang="bs"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>Stranica nije pronađena | Start HN</title></head><body><h1>Stranica nije pronađena</h1><p><a href="https://www.starthn.ba/bs-BA">Početna stranica Start HN</a></p></body></html>'

app.use('*', async (c, next) => {
  const result = resolveCanonicalRequest(new URL(c.req.url), c.req.method)
  if (result?.kind === 'redirect') {
    return c.redirect(result.location, 301)
  }
  if (result?.kind === 'notFound') {
    return new Response(NOT_FOUND_HTML, {
      status: 404,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-store',
        'x-robots-tag': 'noindex',
      },
    })
  }
  return next()
})

// CORS for all /api/* routes
app.use(
  '/api/*',
  cors({
    origin: (origin) => {
      if (!origin) return 'https://starthn.ba'
      if (ALLOWED_ORIGINS.includes(origin) || origin.endsWith('.workers.dev')) {
        return origin
      }
      return 'https://starthn.ba'
    },
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowHeaders: ['Content-Type', 'X-Authorization', 'Authorization'],
    maxAge: 86400,
  }),
)

// Cross-origin headers for API responses (CORP, COOP, Origin-Agent-Cluster,
// …). HSTS, X-Frame-Options, Referrer-Policy and X-Content-Type-Options come
// from withSecurityHeaders below, as on every other response, so /api cannot
// drift from the pages (it used to send a shorter HSTS max-age).
app.use(
  '/api/*',
  secureHeaders({
    strictTransportSecurity: false,
    xFrameOptions: false,
    referrerPolicy: false,
    xContentTypeOptions: false,
  }),
)

// ─── Maintenance mode ───────────────────────────────────────
app.use('/api/*', async (c, next) => {
  if (c.env?.MAINTENANCE_MODE === 'true') {
    const method = c.req.method
    if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
      return c.json(
        {
          error:
            'Maintenance in progress. Write endpoints are temporarily unavailable.',
        },
        503,
      )
    }
  }
  await next()
})

// ─── Image proxy ────────────────────────────────────────────
app.get('/img/*', (c) => handleImageRequest(c))

// ─── D1_PRIMARY feature-flag routing ───────────────────────
// When D1_PRIMARY=true, route auth/profile/admin through D1 handlers.
// Missing bindings and handler errors fail closed so local Wrangler cannot
// silently proxy to Azure and hide a broken D1/R2 setup.
type RouteHandler = (request: Request, env: any) => Promise<Response | null>

type D1PrimaryRouteOptions = {
  requiredBindings?: readonly string[]
  proxyOnNull?: boolean
}

function d1PrimaryError(
  message: string,
  status = 500,
  extra: Record<string, unknown> = {},
) {
  return new Response(JSON.stringify({ error: message, ...extra }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

async function handleD1PrimaryRoute(
  c: any,
  handler: RouteHandler,
  options: D1PrimaryRouteOptions = {},
) {
  if (!isD1PrimaryEnabled(c.env)) return proxyToAzure(c)

  const missing = getD1PrimaryMissingBindings(c.env, options.requiredBindings)
  if (missing.length > 0) {
    return d1PrimaryError(
      'D1_PRIMARY is enabled but required Worker bindings are missing.',
      500,
      {
        missingBindings: missing,
        hint: 'For local `npx wrangler dev`, set these in .dev.vars. Do not let this route proxy to Azure.',
      },
    )
  }

  try {
    const response = await handler(c.req.raw, c.env)
    if (response) return response
  } catch (e) {
    console.error('[d1-primary] Local route failed:', e)
    return d1PrimaryError('D1_PRIMARY route failed locally.', 500)
  }

  if (options.proxyOnNull) {
    return proxyToAzure(c)
  }

  return d1PrimaryError('D1_PRIMARY route is not implemented locally.', 501, {
    path: c.req.path,
  })
}

// ─── Auth routes ────────────────────────────────────────────
app.all('/api/auth/*', (c) => handleD1PrimaryRoute(c, handleAuthRoute))

// ─── User/profile routes ────────────────────────────────────
app.all('/api/user/*', (c) =>
  handleD1PrimaryRoute(c, handleProfileRoute, { proxyOnNull: true }),
)

// ─── Admin routes ──────────────────────────────────────────
app.all('/api/manage/*', (c) =>
  handleD1PrimaryRoute(
    c,
    (req, env) => handleAdminRoute(req, env, c.executionCtx),
    { proxyOnNull: true },
  ),
)
app.get('/api/roles', (c) =>
  handleD1PrimaryRoute(
    c,
    (req, env) => handleAdminRoute(req, env, c.executionCtx),
    { proxyOnNull: true },
  ),
)
app.get('/api/roles/*', (c) =>
  handleD1PrimaryRoute(
    c,
    (req, env) => handleAdminRoute(req, env, c.executionCtx),
    { proxyOnNull: true },
  ),
)
app.get('/api/permissions', (c) =>
  handleD1PrimaryRoute(
    c,
    (req, env) => handleAdminRoute(req, env, c.executionCtx),
    { proxyOnNull: true },
  ),
)

// ─── Upload routes ─────────────────────────────────────────
app.post('/api/upload/image', (c) =>
  handleD1PrimaryRoute(c, handleUploadRoute, {
    requiredBindings: ['DB', 'JWT_SECRET', 'IMG_CACHE'],
  }),
)

// ─── Public reads (D1 at edge) ─────────────────────────────
app.get('/api/blog', handleEdgeRead)
app.get('/api/blog/:slug', handleEdgeRead)
app.get('/api/blog/categories', handleEdgeRead)
app.get('/api/blog/tags', handleEdgeRead)
app.get('/api/case-studies', handleEdgeRead)
app.get('/api/case-studies/:slug', handleEdgeRead)
app.get('/api/authors', handleEdgeRead)
app.get('/api/authors/:slug', handleEdgeRead)

async function handleEdgeRead(c: any) {
  if (!c.env?.DB) return proxyToAzure(c)

  const response = await handleD1Route(c.req.raw, c.env)
  if (response) return response

  return proxyToAzure(c)
}

// Sitemap handling is done inside the SSR catch-all below (before TanStack)
// because Hono's wildcard routing doesn't match paths with a leading '.' in
// the wildcard portion (e.g. '/sitemap*' won't match '/sitemap.xml').

// ─── Internal endpoints (shared-secret auth) ───────────────
app.get('/api/internal/health', (c) => handleHealth(c))

// ─── Azure proxy fallback (auth, chat, uploads, etc.) ──────
app.all('/api/*', (c) => proxyToAzure(c))

async function proxyToAzure(c: any): Promise<Response> {
  const request = c.req.raw
  const apiOrigin = getApiOrigin(c.env)
  const url = new URL(request.url)
  const targetUrl = `${apiOrigin}${url.pathname}${url.search}`

  const headers = new Headers(request.headers)
  headers.set('Host', new URL(apiOrigin).host)
  headers.delete('cf-connecting-ip')
  headers.delete('cf-ray')

  const proxyRequest = new Request(targetUrl, {
    method: request.method,
    headers,
    body:
      request.method !== 'GET' && request.method !== 'HEAD'
        ? request.body
        : undefined,
    redirect: 'manual',
  })

  const response = await fetch(proxyRequest)

  // Edge cache for cacheable GET requests
  if (request.method === 'GET') {
    const ttl = getCacheTtl(url.pathname)
    if (ttl !== null) {
      const cache = caches.default
      const cacheKey = new Request(url.toString(), { method: 'GET' })
      const cached = await cache.match(cacheKey)
      if (cached) return cached

      const cachedResponse = new Response(response.body, response)
      cachedResponse.headers.set('Cache-Control', `public, max-age=${ttl}`)
      c.executionCtx?.waitUntil(cache.put(cacheKey, cachedResponse.clone()))
      return cachedResponse
    }
  }

  return response
}

function getCacheTtl(pathname: string): number | null {
  if (/^\/api\/(blog|case-studies|team)\/[^/]+$/.test(pathname)) return 3600
  if (/^\/api\/(blog|case-studies|team|categories|tags)$/.test(pathname))
    return 300
  return null
}

// ─── SSR fallback (TanStack Start) ─────────────────────────
app.all('*', async (c) => {
  const request = c.req.raw
  const url = new URL(request.url)

  // Sitemaps: must intercept before TanStack SSR, which would treat
  // "sitemap.xml" as a locale segment and route it into the app. The handler
  // answers 410 for /sitemap-<code>.xml of any non-indexable locale.
  const { pathname } = url
  if (
    pathname === '/sitemap.xml' ||
    (pathname.startsWith('/sitemap-') && pathname.endsWith('.xml'))
  ) {
    const res = await handleSitemap(request, c.env)
    if (res) return res
    return c.notFound()
  }

  // Edge-cache HTML responses via the Cache API.
  // (s-maxage headers alone have no effect when a Worker handles the request.)
  // Private routes (login, admin, account) never touch the cache. The key
  // ignores utm_* and ad click IDs, so campaign links reuse the clean page;
  // only clean URLs store entries, so no cached page carries campaign state.
  // With the version_metadata binding, each deploy gets its own keys, so no
  // page from the previous deploy (linking deleted /assets files) is replayed.
  const cacheablePath = isHtmlCacheable(pathname)
  const cache =
    request.method === 'GET' && cacheablePath ? caches.default : null
  const cacheKeyUrl = htmlCacheKeyUrl(url)
  const cacheKey = cache
    ? new Request(htmlCacheKey(cacheKeyUrl, deploymentIdFrom(c.env)), {
        method: 'GET',
      })
    : null
  const isCleanUrl = cacheKeyUrl.search === url.search

  if (cache && cacheKey) {
    const cached = await cache.match(cacheKey)
    if (cached) {
      // Re-wrap: the stored copy's headers are immutable, and the zone's
      // Browser Cache TTL must not turn a hit into a 4-hour browser cache.
      const hit = new Response(cached.body, cached)
      hit.headers.set('Cache-Control', HTML_CACHE_CONTROL)
      return hit
    }
  }

  // Make D1 + ASSETS available to route loaders during SSR. The bindings are
  // the same for every request in this isolate, so they are set each time and
  // never cleared: clearing them when one request finishes would pull them
  // out from under a concurrent request that is still rendering.
  setD1(c.env?.DB)
  setAssets(c.env?.ASSETS)

  // Pages are HTML whatever the Accept header asks for: Start would answer
  // "Accept: text/markdown" or "application/json" with a 500 otherwise.
  const response = await handler.fetch(withHtmlAccept(request))

  if (response.headers.get('Content-Type')?.includes('text/html')) {
    const headers = new Headers(response.headers)
    headers.set(
      'Cache-Control',
      cacheablePath ? HTML_CACHE_CONTROL : 'private, no-store',
    )
    const cacheable = new Response(response.body, {
      status: response.status,
      headers,
    })

    if (cache && cacheKey && isCleanUrl && response.status === 200) {
      c.executionCtx?.waitUntil(cache.put(cacheKey, cacheable.clone()))
    }

    return cacheable
  }

  return response
})

// ─── Export ────────────────────────────────────────────────
// Every response the Worker sends (pages, cache hits, 301s, 404s, 410s,
// sitemaps, images, /api) leaves with the security headers.
// Static files get the same set from public/_headers.
const fetchWithSecurityHeaders: typeof app.fetch = async (
  request,
  env,
  executionCtx,
) => withSecurityHeaders(request, await app.fetch(request, env, executionCtx))

const serverEntry = createServerEntry({ fetch: fetchWithSecurityHeaders })

export default {
  fetch: serverEntry.fetch,
  async queue(batch: MessageBatch<ImageWriteMessage>, env: Bindings) {
    await handleR2WriteQueue(batch, env)
  },
}
