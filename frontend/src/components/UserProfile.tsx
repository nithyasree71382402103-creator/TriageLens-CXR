import { useState } from 'react'
import {
  ChevronDown,
  LogOut,
  Mail,
  ShieldCheck,
  UserRound,
} from 'lucide-react'

import type { AuthUser } from '../services/authApi'

interface UserProfileProps {
  user: AuthUser
  onLogout: () => void
}

export default function UserProfile({
  user,
  onLogout,
}: UserProfileProps) {
  const [open, setOpen] = useState(false)
  const [imageError, setImageError] = useState(false)

  const initials = (user.name || user.email || 'User')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(word => word[0].toUpperCase())
    .join('')

  return (
    <div className="relative">

      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex items-center gap-3 rounded-xl
        px-3 py-2 hover:bg-emerald-50 transition"
      >

        {user.picture && !imageError ? (
          <img
            src={user.picture}
            alt="Google profile"
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="w-11 h-11 rounded-full
            object-cover border-2 border-emerald-200"
          />
        ) : (
          <div className="w-11 h-11 rounded-full
            bg-emerald-100 text-emerald-800
            flex items-center justify-center font-bold">
            {initials}
          </div>
        )}

        <div className="text-left">
          <p className="font-semibold text-slate-900">
            {user.name}
          </p>

          <p className="text-xs text-slate-500">
            Research Workspace
          </p>
        </div>

        <ChevronDown
          size={17}
          className={`text-slate-500 transition-transform
          ${open ? 'rotate-180' : ''}`}
        />

      </button>

      {open && (
        <div className="absolute right-0 top-full mt-3
          w-80 max-w-[90vw] bg-white border border-slate-200
          rounded-2xl shadow-xl z-50 overflow-hidden">

          <div className="bg-emerald-50 p-5">

            <p className="text-xs font-semibold
              text-emerald-700 uppercase tracking-wider">
              Google Account
            </p>

            <h3 className="font-bold text-lg
              text-slate-900 mt-2 break-words">
              {user.name}
            </h3>

            <p className="text-sm text-slate-500
              break-all mt-1">
              {user.email}
            </p>

          </div>

          <div className="p-4 space-y-4">

            <div className="flex items-center gap-3">
              <UserRound
                size={20}
                className="text-emerald-700"
              />

              <div>
                <p className="text-sm font-semibold">
                  Account Type
                </p>

                <p className="text-xs text-slate-500">
                  Research Workspace User
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Mail
                size={20}
                className="text-emerald-700 shrink-0"
              />

              <div className="min-w-0">
                <p className="text-sm font-semibold">
                  Email Address
                </p>

                <p className="text-xs text-slate-500 break-all">
                  {user.email}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <ShieldCheck
                size={20}
                className="text-emerald-700"
              />

              <div>
                <p className="text-sm font-semibold">
                  Authentication
                </p>

                <p className="text-xs text-slate-500">
                  Signed in with Google
                </p>
              </div>
            </div>

          </div>

          <div className="border-t p-3">

            <button
              type="button"
              onClick={() => {
                setOpen(false)
                onLogout()
              }}
              className="w-full flex items-center gap-3
              px-4 py-3 rounded-xl text-red-600
              hover:bg-red-50 transition font-semibold"
            >
              <LogOut size={20} />
              Sign Out
            </button>

          </div>

        </div>
      )}

    </div>
  )
}