import { useState, useEffect } from 'react'

import Login from './pages/Login'
import Dashboard from './pages/Dashboard'

import type { AuthResponse } from './services/authApi'

import {
  setAccessToken,
  clearAccessToken
} from './services/apiClient'

import { useStudyStore } from './store/useStudyStore'
import { useReviewStore } from './store/useReviewStore'

function App() {

  const [session, setSession] =
    useState<AuthResponse | null>(null)

  function handleLogin(auth: AuthResponse) {

    setAccessToken(auth.access_token)

    setSession(auth)

  }

  function handleLogout() {

    clearAccessToken()

    useStudyStore.getState().resetStudy()

    useReviewStore.getState().resetReview()

    setSession(null)

  }

  useEffect(() => {

    function handleSessionExpired() {

      handleLogout()

    }

    window.addEventListener(
      'triagelens-session-expired',
      handleSessionExpired
    )

    return () => {

      window.removeEventListener(
        'triagelens-session-expired',
        handleSessionExpired
      )

    }

  }, [])

  useEffect(() => {

    if (!session) return

    const timer = window.setTimeout(() => {

      handleLogout()

    }, 2 * 60 * 60 * 1000)

    return () => window.clearTimeout(timer)

  }, [session])

  return (
    <>
      {session ? (

        <Dashboard
          user={session.user}
          onLogout={handleLogout}
        />

      ) : (

        <Login onLogin={handleLogin} />

      )}
    </>
  )
}

export default App