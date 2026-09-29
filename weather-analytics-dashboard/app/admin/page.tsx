'use client'

import { Loader2, RefreshCw, ShieldCheck } from 'lucide-react'
import { AppShell } from '@/components/app-shell'
import { FilterBar } from '@/components/filter-bar'
import { ModerationPanel } from '@/components/moderation-panel'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useReportFilters, useReports } from '@/lib/use-reports'
import type { VerificationStatus } from '@/lib/types'

const QUEUE_TABS: { label: string; status: VerificationStatus | 'all' }[] = [
  { label: 'Needs review', status: 'unverified' },
  { label: 'Pending', status: 'pending' },
  { label: 'Flagged', status: 'flagged' },
  { label: 'Escalated', status: 'escalated' },
  { label: 'All low-trust', status: 'all' },
]

export default function AdminPage() {
  const controller = useReportFilters({ maxTrustScore: 60, status: 'unverified' })
  const { filters, setFilters, setStatus } = controller
  const { reports, total, isLoading, isValidating, refresh, moderate } = useReports(filters)

  const threshold = filters.maxTrustScore ?? 100

  return (
    <AppShell>
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-5 text-primary" />
              <h1 className="text-balance text-xl font-semibold tracking-tight">Admin Moderation</h1>
            </div>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Review low-trust and unverified reports. Approve genuine incidents, flag misinformation,
              or escalate critical events to NDRF for field response.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isValidating && (
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" /> Syncing
              </span>
            )}
            <Button variant="outline" size="sm" onClick={() => refresh()}>
              <RefreshCw /> Refresh
            </Button>
          </div>
        </div>

        {/* Queue tabs */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-card p-1.5">
          {QUEUE_TABS.map((tab) => {
            const active = filters.status === tab.status
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => setStatus(tab.status)}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                  active
                    ? 'bg-secondary text-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Trust threshold control */}
        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-card p-4">
          <label htmlFor="trust-threshold" className="text-sm font-medium">
            Trust threshold
          </label>
          <input
            id="trust-threshold"
            type="range"
            min={0}
            max={100}
            step={5}
            value={threshold}
            onChange={(e) => setFilters((f) => ({ ...f, maxTrustScore: Number(e.target.value) }))}
            className="h-1.5 w-56 max-w-full cursor-pointer accent-primary"
          />
          <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs tabular-nums">
            ≤ {threshold}%
          </span>
          <p className="text-xs text-muted-foreground">
            Only reports at or below this model trust score enter the queue.
          </p>
          <span className="ml-auto text-sm text-muted-foreground">
            <span className="font-medium text-foreground tabular-nums">{total}</span> in queue
          </span>
        </div>

        <FilterBar controller={controller} showStatus={false} />

        <ModerationPanel reports={reports} loading={isLoading} onModerate={moderate} />
      </div>
    </AppShell>
  )
}
