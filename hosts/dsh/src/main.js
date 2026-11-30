export const name = 'newma-deepsee'
const route = '/newma-deepsee/health'

export function apply(ctx) {
  const port = Number(process.env.NEWMA_DEEPSEE_DSH_PORT ?? '8001')
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('NEWMA_DEEPSEE_DSH_PORT must be a port between 1 and 65535')
  }
  const upstream = `http://127.0.0.1:${port}/api/health`

  async function checkConnection(req, res) {
    if (req.url !== route) {
      res.writeHead(404).end()
      return
    }
    if (req.method !== 'POST') {
      res.writeHead(405, { allow: 'POST' }).end()
      return
    }
    if (req.headers['sec-fetch-site'] !== 'same-origin' || req.headers['x-newma-connection-check'] !== '1') {
      res.writeHead(403).end()
      return
    }

    try {
      const response = await fetch(upstream, {
        redirect: 'error',
        signal: AbortSignal.timeout(2000),
      })
      if (response.ok && response.headers.get('content-type')?.startsWith('application/json')) {
        const health = await response.json()
        if (health?.status === 'ok' && Object.hasOwn(health, 'chatlog_http_base') && Object.hasOwn(health, 'chatlog_dir')) {
          res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' })
            .end(JSON.stringify({ port }))
          return
        }
      } else {
        await response.body?.cancel()
      }
    } catch {
      // An unavailable upstream or invalid health response uses the same browser status.
    }
    res.writeHead(503, { 'cache-control': 'no-store' }).end()
  }

  ctx.inject(['webServer'], child => {
    child.effect(() => child.webServer.register({
      kind: 'prefix',
      path: route,
      handler: checkConnection,
    }), 'newma-deepsee connection check')
  })
}
