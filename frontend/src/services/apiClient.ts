const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  'http://127.0.0.1:8000'
).replace(/\/+$/, '')

let accessToken: string | null = null

export function setAccessToken(token: string) {
  accessToken = token
}

export function getAccessToken() {
  return accessToken
}

export function clearAccessToken() {
  accessToken = null
}

export async function authenticatedFetch(
  path: string,
  options: RequestInit = {}
): Promise<Response> {

  if (!accessToken) {
    throw new Error(
      'Authentication required. Please sign in.'
    )
  }

  if (!path.startsWith('/api/')) {
    throw new Error('Invalid API path.')
  }

  const requestToken = accessToken

  const headers = new Headers(options.headers)

  headers.set(
    'Authorization',
    `Bearer ${requestToken}`
  )

  let response: Response

  try {

    response = await fetch(
      `${API_BASE_URL}${path}`,
      {
        ...options,
        headers,
        redirect: 'error'
      }
    )

  } catch {

    throw new Error(
      'Cannot connect to the backend server.'
    )

  }

  if (response.status === 401) {

    if (accessToken === requestToken) {

      clearAccessToken()

      window.dispatchEvent(
        new Event('triagelens-session-expired')
      )

    }

    throw new Error(
      'Session expired. Please sign in again.'
    )

  }

  if (response.status === 403) {

    throw new Error(
      'Access denied. You do not have permission.'
    )

  }

  return response
}
