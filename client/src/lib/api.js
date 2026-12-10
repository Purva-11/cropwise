const apiHost = import.meta.env.VITE_API_HOST?.trim()
const apiOrigin = apiHost ? `https://${apiHost.replace(/^https?:\/\//, '').replace(/\/+$/, '')}` : ''

export function apiUrl(path) {
  return `${apiOrigin}${path.startsWith('/') ? path : `/${path}`}`
}
