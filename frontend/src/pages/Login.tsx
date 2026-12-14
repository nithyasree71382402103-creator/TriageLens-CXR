
import { useState } from 'react'
import { GoogleLogin } from '@react-oauth/google'
import { motion } from 'framer-motion'
import {
  Activity,
  ShieldCheck,
  ScanLine,
  BrainCircuit,
  FileCheck,
  Loader2,
  AlertCircle,
} from 'lucide-react'

import { loginWithGoogle } from '../services/authApi'
import type { AuthResponse } from '../services/authApi'

interface LoginProps {
  onLogin: (session: AuthResponse) => void
}

export default function Login({ onLogin }: LoginProps) {

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleGoogleLogin(
    credential?: string
  ) {
    if (!credential) {
      setError('Google credential was not received.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const session = await loginWithGoogle(credential)
      onLogin(session)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Authentication failed.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F7F2] text-[#203D31]">

      <header className="flex items-center justify-between px-6 py-6 lg:px-12">

        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-[#315D4D] p-3 text-white">
            <Activity size={26} />
          </div>

          <div>
            <h1 className="text-xl font-bold">
              TriageLens CXR
            </h1>
            <p className="text-xs text-[#789286]">
              Intelligent Radiology Workspace
            </p>
          </div>
        </div>

        <span className="hidden rounded-full border border-[#C9D9CE] px-4 py-2 text-xs sm:block">
          Research Edition
        </span>

      </header>

      <main className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-10 lg:grid-cols-2 lg:px-12">

        <motion.section
          initial={{ opacity: 0, x: -25 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7 }}
          className="mx-auto w-full max-w-md"
        >

          <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-[#E3ECE3] px-4 py-2 text-xs font-medium tracking-wider">
            <Activity size={15} />
            AI-POWERED RADIOLOGY
          </div>

          <h2 className="mb-5 text-5xl font-semibold leading-tight tracking-tight lg:text-6xl">
            Welcome
            <br />
            <span className="text-[#729682]">
              back.
            </span>
          </h2>

          <p className="mb-8 text-lg leading-relaxed text-[#687F72]">
            Precision in every scan.
            Confidence in every decision.
            Access your intelligent chest X-ray
            research workspace.
          </p>

          <div className="rounded-3xl border border-[#DDE5DB] bg-white p-7 shadow-sm">

            <h3 className="mb-2 text-xl font-semibold">
              Sign in to your workspace
            </h3>

            <p className="mb-6 text-sm text-gray-500">
              Continue using your Google account.
            </p>

            {error && (
              <div className="mb-5 flex gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                <AlertCircle size={18} />
                <span>{error}</span>
              </div>
            )}

            {loading ? (
              <div className="flex items-center justify-center gap-3 rounded-xl bg-[#E5EEE6] p-4">
                <Loader2 className="animate-spin" size={20} />
                Verifying your account...
              </div>
            ) : (
              <div className="flex justify-center">
                <GoogleLogin
                  onSuccess={(response) =>
                    handleGoogleLogin(response.credential)
                  }
                  onError={() =>
                    setError('Google sign-in failed. Try again.')
                  }
                  theme="outline"
                  size="large"
                  shape="pill"
                  text="signin_with"
                  width="260"
                />
              </div>
            )}

            <div className="mt-6 flex items-center justify-center gap-2 text-xs text-[#789286]">
              <ShieldCheck size={16} />
              Google identity verification
            </div>

          </div>

          <p className="mt-6 text-center text-xs leading-relaxed text-gray-500">
            Research demonstration only.
            Not intended for clinical diagnosis.
          </p>

        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="relative overflow-hidden rounded-[36px] bg-gradient-to-br from-[#193D32] to-[#527A65] p-8 text-white lg:p-12"
        >

          <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/10 blur-3xl" />

          <div className="relative">

            <div className="mb-6 flex items-center gap-2 text-sm text-emerald-100">
              <ScanLine size={18} />
              Advanced Medical Imaging
            </div>

            <div className="relative mx-auto mb-8 max-w-sm overflow-hidden rounded-3xl border border-white/20 bg-black/20 p-6">

              <svg
                viewBox="0 0 300 320"
                className="w-full"
                fill="none"
                aria-label="Stylized lung illustration"
                role="img"
              >

                <defs>
                  <linearGradient id="lung" x1="0" y1="0" x2="1" y2="1">
                    <stop stopColor="#D1FAE5" stopOpacity=".5" />
                    <stop offset="1" stopColor="#6EE7B7" stopOpacity=".12" />
                  </linearGradient>
                </defs>

                {Array.from({ length: 12 }).map((_, i) => (
                  <g key={i} opacity=".08">
                    <path
                      d={`M${i * 28} 0 V320`}
                      stroke="white"
                    />
                    <path
                      d={`M0 ${i * 28} H300`}
                      stroke="white"
                    />
                  </g>
                ))}

                <path
                  d="M140 65 C105 35 50 80 40 155 C20 225 55 270 100 250 C132 237 140 200 140 160Z"
                  fill="url(#lung)"
                  stroke="#A7F3D0"
                  strokeWidth="2"
                />

                <path
                  d="M160 65 C195 35 250 80 260 155 C280 225 245 270 200 250 C168 237 160 200 160 160Z"
                  fill="url(#lung)"
                  stroke="#A7F3D0"
                  strokeWidth="2"
                />

                <path
                  d="M150 25 V115 L95 165 M150 115 L205 165 M95 165 L65 200 M95 165 L115 215 M205 165 L235 200 M205 165 L185 215"
                  stroke="#D1FAE5"
                  strokeWidth="5"
                  strokeLinecap="round"
                />

                {Array.from({ length: 8 }).map((_, i) => (
                  <g key={i} opacity=".25">
                    <path
                      d={`M40 ${85 + i * 22} Q90 ${55 + i * 23} 140 ${90 + i * 22}`}
                      stroke="#D1FAE5"
                      strokeWidth="3"
                    />
                    <path
                      d={`M160 ${90 + i * 22} Q210 ${55 + i * 23} 260 ${85 + i * 22}`}
                      stroke="#D1FAE5"
                      strokeWidth="3"
                    />
                  </g>
                ))}

                <text
                  x="150"
                  y="302"
                  textAnchor="middle"
                  fill="#A7F3D0"
                  fontSize="10"
                  letterSpacing="3"
                >
                  CXR RESEARCH
                </text>

              </svg>

              <motion.div
                animate={{ top: ['10%', '85%', '10%'] }}
                transition={{
                  duration: 5,
                  repeat: Infinity,
                  ease: 'linear',
                }}
                className="absolute left-5 right-5 h-px bg-emerald-300 shadow-[0_0_20px_5px_#6ee7b755]"
              />

            </div>

            <h2 className="mb-3 text-4xl font-semibold tracking-tight">
              Clarity in every scan.
            </h2>

            <p className="mb-8 leading-relaxed text-emerald-100/80">
              Intelligent insights.
              Human-led decisions.
              Designed for responsible medical AI research.
            </p>

            <div className="grid grid-cols-3 gap-3">

              {[
                { icon: ScanLine, label: 'DICOM' },
                { icon: BrainCircuit, label: 'AI Research' },
                { icon: FileCheck, label: 'Review' },
              ].map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className="rounded-2xl border border-white/10 bg-white/10 p-4 text-center"
                >
                  <Icon
                    size={24}
                    className="mx-auto mb-2 text-emerald-200"
                  />
                  <p className="text-xs">{label}</p>
                </div>
              ))}

            </div>

          </div>

        </motion.section>

      </main>

      <footer className="px-6 py-6 text-center text-xs text-[#789286]">
        © 2026 TriageLens CXR · Research use only
      </footer>

    </div>
  )
}
