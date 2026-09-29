'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, ShieldCheck, Radio } from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin', label: 'Admin Moderation', icon: ShieldCheck },
]

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-border bg-card/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-6 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Radio className="size-4.5" />
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-sm font-semibold tracking-tight">MetShield</span>
              <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                Weather Analytics
              </span>
            </span>
          </Link>

          <nav className="flex items-center gap-1">
            {NAV.map(({ href, label, icon: Icon }) => {
              const active = pathname === href
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                    active
                      ? 'bg-secondary text-foreground'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  <Icon className="size-4" />
                  {label}
                </Link>
              )
            })}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <span className="flex items-center gap-1.5 rounded-full border border-severity-low/30 bg-severity-low/10 px-2.5 py-1 text-xs font-medium text-severity-low">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-severity-low opacity-60" />
                <span className="relative inline-flex size-1.5 rounded-full bg-severity-low" />
              </span>
              Live feed
            </span>
            <div className="hidden items-center gap-2 border-l border-border pl-3 sm:flex">
              <div className="flex size-7 items-center justify-center rounded-full bg-secondary text-xs font-semibold">
                OP
              </div>
              <div className="flex flex-col leading-tight">
                <span className="text-xs font-medium">Ops Officer</span>
                <span className="text-[10px] text-muted-foreground">NDRF Cell</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6">{children}</main>
    </div>
  )
}
