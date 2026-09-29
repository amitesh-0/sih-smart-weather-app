'use client'

import { Inbox, MapPin } from 'lucide-react'
import { EventIcon } from '@/components/event-icon'
import { WeatherImage } from '@/components/weather-image'
import { SeverityBadge, StatusBadge, TrustScore } from '@/components/badges'
import { relativeTime } from '@/lib/format'
import { EVENT_LABELS, type WeatherReport } from '@/lib/types'

interface ReportsTableProps {
  reports: WeatherReport[]
  loading?: boolean
  onOpenImagePreview?: (city?: string, event?: string) => void
}

export function ReportsTable({ reports, loading, onOpenImagePreview }: ReportsTableProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-4 py-3 font-medium sr-only">Image</th>
              <th className="px-4 py-3 font-medium">Report</th>
              <th className="px-4 py-3 font-medium">Event</th>
              <th className="px-4 py-3 font-medium">Location</th>
              <th className="px-4 py-3 font-medium">Severity</th>
              <th className="px-4 py-3 font-medium">Trust</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Reported</th>
            </tr>
          </thead>
          <tbody>
            {loading && reports.length === 0
              ? Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b border-border/60">
                    {Array.from({ length: 8 }).map((__, j) => (
                      <td key={j} className="px-4 py-3.5">
                        <div className="h-4 w-full max-w-28 animate-pulse rounded bg-muted" />
                      </td>
                    ))}
                  </tr>
                ))
              : reports.map((r) => (
                  <tr
                    key={r.id}
                    className="border-b border-border/60 transition-colors last:border-0 hover:bg-muted/30"
                  >
                    <td className="py-3.5 pl-4 align-top">
                      <button
                        type="button"
                        onClick={() => onOpenImagePreview?.(r.location, r.event)}
                        className="group relative block cursor-pointer transition-transform hover:scale-105 focus:outline-none"
                        title="Click to view ground photo preview"
                      >
                        <WeatherImage
                          event={r.event}
                          location={r.location}
                          className="h-11 w-16 shrink-0 transition-opacity group-hover:opacity-90 ring-1 ring-border/80 group-hover:ring-primary/60 rounded-md"
                        />
                      </button>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <div className="font-mono text-xs text-muted-foreground">{r.id}</div>
                      <div className="mt-0.5 max-w-64 truncate text-sm text-foreground">
                        {r.description}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <span className="inline-flex items-center gap-2 whitespace-nowrap text-sm">
                        <EventIcon event={r.event} className="size-4 text-muted-foreground" />
                        {EVENT_LABELS[r.event]}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <div className="flex items-center gap-1.5 whitespace-nowrap">
                        <MapPin className="size-3.5 text-muted-foreground" />
                        <span>{r.location}</span>
                      </div>
                      <div className="mt-0.5 text-xs text-muted-foreground">{r.state}</div>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <SeverityBadge severity={r.severity} />
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <TrustScore score={r.trustScore} />
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-4 py-3.5 align-top whitespace-nowrap text-xs text-muted-foreground">
                      {relativeTime(r.reportedAt)}
                      <div className="mt-0.5">{r.source}</div>
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>

      {!loading && reports.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
          <Inbox className="size-8 text-muted-foreground" />
          <p className="text-sm font-medium">No reports match your filters</p>
          <p className="text-xs text-muted-foreground">Try widening the date range or clearing filters.</p>
        </div>
      )}
    </div>
  )
}
