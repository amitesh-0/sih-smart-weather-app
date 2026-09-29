'use client'

import { useState } from 'react'
import { CheckCircle2, ChevronDown, Flag, MapPin, ShieldAlert, ThumbsUp, User } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { EventIcon } from '@/components/event-icon'
import { WeatherImage } from '@/components/weather-image'
import { SeverityBadge, StatusBadge, TrustScore } from '@/components/badges'
import { fullTimestamp, relativeTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { EVENT_LABELS, type ModerationAction, type WeatherReport } from '@/lib/types'

interface ModerationPanelProps {
  reports: WeatherReport[]
  loading?: boolean
  onModerate: (id: string, action: ModerationAction) => Promise<void>
}

export function ModerationPanel({ reports, loading, onModerate }: ModerationPanelProps) {
  const [expanded, setExpanded] = useState<string | null>(null)
  const [busy, setBusy] = useState<Record<string, ModerationAction | undefined>>({})

  async function handle(id: string, action: ModerationAction) {
    setBusy((b) => ({ ...b, [id]: action }))
    try {
      await onModerate(id, action)
    } finally {
      setBusy((b) => ({ ...b, [id]: undefined }))
    }
  }

  if (!loading && reports.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-border bg-card py-16 text-center">
        <CheckCircle2 className="size-8 text-verified" />
        <p className="text-sm font-medium">Queue is clear</p>
        <p className="text-xs text-muted-foreground">
          No reports match the current review criteria. Great work.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {loading && reports.length === 0
        ? Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl border border-border bg-card" />
          ))
        : reports.map((r) => {
            const isOpen = expanded === r.id
            const rowBusy = busy[r.id]
            return (
              <div key={r.id} className="rounded-xl border border-border bg-card">
                <div className="flex flex-wrap items-center gap-4 p-4">
                  <div className="flex min-w-56 flex-1 items-start gap-3">
                    <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <EventIcon event={r.event} className="size-4.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-muted-foreground">{r.id}</span>
                        <StatusBadge status={r.status} />
                      </div>
                      <p className="mt-1 truncate text-sm font-medium">{r.description}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="size-3" /> {r.location}, {r.state}
                        </span>
                        <span>{EVENT_LABELS[r.event]}</span>
                        <span>{relativeTime(r.reportedAt)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-start gap-2">
                    <SeverityBadge severity={r.severity} />
                    <TrustScore score={r.trustScore} />
                  </div>

                  {/* Moderation actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      onClick={() => handle(r.id, 'approve')}
                      disabled={!!rowBusy || r.status === 'verified'}
                      className="bg-verified text-primary-foreground hover:bg-verified/85"
                    >
                      <CheckCircle2 />
                      {rowBusy === 'approve' ? 'Approving…' : 'Approve'}
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handle(r.id, 'flag')}
                      disabled={!!rowBusy || r.status === 'flagged'}
                    >
                      <Flag />
                      {rowBusy === 'flag' ? 'Flagging…' : 'Flag as Fake'}
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handle(r.id, 'escalate')}
                      disabled={!!rowBusy || r.status === 'escalated'}
                      className="bg-severity-severe/15 text-severity-severe hover:bg-severity-severe/25"
                    >
                      <ShieldAlert />
                      {rowBusy === 'escalate' ? 'Escalating…' : 'Escalate to NDRF'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={isOpen ? 'Collapse details' : 'Expand details'}
                      aria-expanded={isOpen}
                      onClick={() => setExpanded(isOpen ? null : r.id)}
                    >
                      <ChevronDown className={cn('transition-transform', isOpen && 'rotate-180')} />
                    </Button>
                  </div>
                </div>

                {isOpen && (
                  <div className="grid gap-4 border-t border-border p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
                    <div className="sm:col-span-2 lg:col-span-1 lg:row-span-2">
                      <p className="mb-1 text-xs font-medium text-muted-foreground">Condition</p>
                      <WeatherImage
                        event={r.event}
                        location={r.location}
                        caption
                        className="aspect-video w-full lg:aspect-square"
                      />
                    </div>
                    <Detail label="Reporter">
                      <span className="inline-flex items-center gap-1.5">
                        <User className="size-3.5 text-muted-foreground" /> {r.reporter}
                      </span>
                    </Detail>
                    <Detail label="Source">{r.source}</Detail>
                    <Detail label="Community upvotes">
                      <span className="inline-flex items-center gap-1.5">
                        <ThumbsUp className="size-3.5 text-muted-foreground" /> {r.upvotes}
                      </span>
                    </Detail>
                    <Detail label="Reported at">{fullTimestamp(r.reportedAt)}</Detail>
                    <Detail label="Coordinates">
                      <span className="font-mono text-xs">
                        {r.lat.toFixed(3)}, {r.lng.toFixed(3)}
                      </span>
                    </Detail>
                    <Detail label="Model trust score">
                      <TrustScore score={r.trustScore} />
                    </Detail>
                    <div className="sm:col-span-2 lg:col-span-2">
                      <p className="text-xs font-medium text-muted-foreground">Full description</p>
                      <p className="mt-1 text-sm">{r.description}</p>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
    </div>
  )
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <div className="mt-1">{children}</div>
    </div>
  )
}
