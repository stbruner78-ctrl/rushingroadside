'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Truck, LayoutDashboard, FolderOpen, ClipboardList, LogOut, Menu, X } from 'lucide-react'

const nav = [
  { href: '/driver', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/driver/jobs', label: 'My Jobs', icon: ClipboardList },
  { href: '/driver/documents', label: 'Documents', icon: FolderOpen },
]

export default function DriverLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar - desktop */}
      <aside className="hidden lg:flex flex-col w-64 bg-blue-900 text-white">
        <div className="flex items-center gap-3 px-6 py-5 border-b border-blue-800">
          <Truck className="w-7 h-7 text-blue-300" />
          <div>
            <p className="font-bold text-sm">Rushing Roadside</p>
            <p className="text-xs text-blue-400">Driver Portal</p>
          </div>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-1">
          {nav.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors
                ${pathname === href ? 'bg-blue-700 text-white' : 'text-blue-200 hover:bg-blue-800 hover:text-white'}`}
            >
              <Icon className="w-5 h-5" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="px-3 py-4 border-t border-blue-800">
          <button onClick={logout} className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm text-blue-200 hover:bg-blue-800 hover:text-white transition-colors">
            <LogOut className="w-5 h-5" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Mobile header */}
      <div className="flex flex-col flex-1 min-w-0">
        <header className="lg:hidden flex items-center justify-between bg-blue-900 text-white px-4 py-3">
          <div className="flex items-center gap-2">
            <Truck className="w-6 h-6 text-blue-300" />
            <span className="font-bold text-sm">Rushing Roadside</span>
          </div>
          <button onClick={() => setOpen(!open)}>
            {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </header>

        {open && (
          <div className="lg:hidden bg-blue-800 text-white px-3 py-2 space-y-1">
            {nav.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} onClick={() => setOpen(false)}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium
                  ${pathname === href ? 'bg-blue-700' : 'text-blue-200 hover:bg-blue-700'}`}>
                <Icon className="w-5 h-5" />{label}
              </Link>
            ))}
            <button onClick={logout} className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-blue-200 hover:bg-blue-700">
              <LogOut className="w-5 h-5" />Sign out
            </button>
          </div>
        )}

        <main className="flex-1 p-4 lg:p-8">{children}</main>
      </div>
    </div>
  )
}
