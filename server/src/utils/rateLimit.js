export function createRateLimiter({ limit, windowMs, message }) {
  const requests = new Map()
  const cleanup = setInterval(() => {
    const now = Date.now()
    for (const [key, entry] of requests) {
      if (now - entry.startedAt >= windowMs) requests.delete(key)
    }
  }, windowMs)
  cleanup.unref()

  return (req, res, next) => {
    const now = Date.now()
    const key = req.ip || req.socket.remoteAddress || 'unknown'
    let entry = requests.get(key)
    if (!entry || now - entry.startedAt >= windowMs) {
      entry = { startedAt: now, count: 0 }
      requests.set(key, entry)
    }
    if (entry.count >= limit) {
      res.set('Retry-After', String(Math.ceil((entry.startedAt + windowMs - now) / 1000)))
      return res.status(429).json({ error: message })
    }
    entry.count += 1
    next()
  }
}
