const API_BASE_URL = 'http://127.0.0.1:8000'

export interface AuthUser {
  id: string
  email: string
  name: string
  picture: string
}

export interface AuthResponse {
  status: string
  access_token: string
  token_type: string
  user: AuthUser
}

export async function loginWithGoogle(
  credential: string
): Promise<AuthResponse> {

  let response: Response

  try {
    response = await fetch(
      `${API_BASE_URL}/api/auth/google`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ credential }),
      }
    )
  } catch {
    throw new Error(
      'Cannot connect to FastAPI. Check port 8000.'
    )
  }

  const data = await response.json()

  if (!response.ok) {
    throw new Error(
      data.detail || 'Google authentication failed.'
    )
  }

  if (
    data.status !== 'success' ||
    !data.access_token ||
    !data.user?.id
  ) {
    throw new Error('Invalid authentication response.')
  }

  return data as AuthResponse
}

export async function getCurrentUser(
  token: string
): Promise<AuthUser> {

  const response = await fetch(
    `${API_BASE_URL}/api/auth/me`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  )

  if (!response.ok) {
    throw new Error('Invalid or expired session.')
  }

  return response.json()
}