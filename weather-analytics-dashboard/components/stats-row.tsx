'use client'

import { AlertTriangle, CheckCircle2, Clock, Flag, ShieldAlert, Activity } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ReportsResponse } from '@/lib/types'

interface StatsRowProps {
  stats?: ReportsResponse['stats']
  loading?: boolean
}

export function StatsRow({ stats, loading }: StatsRowProps) {
  const items = [
    {
      label: 'Total reports',
      value: stats?.total ?? 0,
      icon: Activity,
      tone: 'text-primary',
      bg: 'bg-primary/10',
    },
    {
      label: 'Verified',
      value: stats?.verified ?? 0,
      icon: CheckCircle2,
      tone: 'text-verified',
      bg: 'bg-verified/10',
    },
    {
      label: 'Pending review',
      value: stats?.pending ?? 0,
      icon: Clock,
      tone: 'text-severity-moderate',
      bg: 'bg-severity-moderate/10',
    },
    {
      label: 'Flagged fake',
      value: stats?.flagged ?? 0,
      icon: Flag,
      tone: 'text-destructive',
      bg: 'bg-destructive/10',
    },
    {
      label: 'Escalated (NDRF)',
      value: stats?.escalated ?? 0,
      icon: ShieldAlert,
      tone: 'text-severity-severe',
      bg: 'bg-severity-severe/10',
    },
    {
      label: 'Avg. trust',
      value: stats ? `${stats.avgTrust}%` : '—',
      icon: AlertTriangle,
      tone: 'text-foreground',
      bg: 'bg-muted',
    },
  ]

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {items.map(({ label, value, icon: Icon, tone, bg }) => (
        <div key={label} className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <span className={cn('flex size-8 items-center justify-center rounded-lg', bg, tone)}>
              <Icon className="size-4" />
            </span>
          </div>
          <p
            className={cn(
              'mt-3 font-mono text-2xl font-semibold tabular-nums',
              loading && 'animate-pulse text-muted-foreground',
            )}
          >
            {loading ? '—' : value}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">{label}</p>
        </div>
      ))}
    </div>
  )
}
