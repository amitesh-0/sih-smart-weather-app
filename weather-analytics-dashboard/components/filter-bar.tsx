'use client'

import { CalendarDays, RotateCcw, Search, SlidersHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { EventIcon } from '@/components/event-icon'
import { cn } from '@/lib/utils'
import {
  EVENT_LABELS,
  EVENT_TYPES,
  SEVERITIES,
  SEVERITY_LABELS,
  STATUS_LABELS,
  STATUSES,
  type EventType,
  type Severity,
  type VerificationStatus,
} from '@/lib/types'
import type { useReportFilters } from '@/lib/use-reports'

type FilterController = ReturnType<typeof useReportFilters>

interface FilterBarProps {
  controller: FilterController
  /** hide the status dropdown when the parent already pins a status */
  showStatus?: boolean
  className?: string
}

const severityDot: Record<Severity, string> = {
  low: 'bg-severity-low',
  moderate: 'bg-severity-moderate',
  severe: 'bg-severity-severe',
  extreme: 'bg-severity-extreme',
}

export function FilterBar({ controller, showStatus = true, className }: FilterBarProps) {
  const { filters, setDateRange, toggleEvent, toggleSeverity, setStatus, setSearch, reset, activeCount } =
    controller

  return (
    <section
      aria-label="Report filters"
      className={cn('rounded-xl border border-border bg-card', className)}
    >
      {/* Top row: search + date range + reset */}
      <div className="flex flex-wrap items-end gap-4 border-b border-border p-4">
        <div className="min-w-56 flex-1">
          <label htmlFor="filter-search" className="mb-1.5 block text-xs font-medium text-muted-foreground">
            Search
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              id="filter-search"
              type="search"
              value={filters.search ?? ''}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ID, location, keyword, reporter…"
              className="h-9 w-full rounded-lg border border-input bg-background pr-3 pl-9 text-sm outline-none placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
            />
          </div>
        </div>

        <div>
          <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <CalendarDays className="size-3.5" /> Date range
          </span>
          <div className="flex items-center gap-2">
            <input
              type="date"
              aria-label="From date"
              value={filters.from ?? ''}
              max={filters.to ?? undefined}
              onChange={(e) => setDateRange(e.target.value || null, filters.to)}
              className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 [color-scheme:dark]"
            />
            <span className="text-muted-foreground">—</span>
            <input
              type="date"
              aria-label="To date"
              value={filters.to ?? ''}
              min={filters.from ?? undefined}
              onChange={(e) => setDateRange(filters.from, e.target.value || null)}
              className="h-9 rounded-lg border border-input bg-background px-2.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40 [color-scheme:dark]"
            />
          </div>
        </div>

        {showStatus && (
          <div>
            <label
              htmlFor="filter-status"
              className="mb-1.5 block text-xs font-medium text-muted-foreground"
            >
              Verification status
            </label>
            <select
              id="filter-status"
              value={filters.status}
              onChange={(e) => setStatus(e.target.value as VerificationStatus | 'all')}
              className="h-9 min-w-44 rounded-lg border border-input bg-background px-2.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
            >
              <option value="all">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
        )}

        <Button
          variant="ghost"
          size="sm"
          onClick={() => reset()}
          disabled={activeCount === 0}
          className="ml-auto"
        >
          <RotateCcw /> Reset
          {activeCount > 0 && (
            <span className="ml-1 rounded-full bg-primary/15 px-1.5 text-xs text-primary tabular-nums">
              {activeCount}
            </span>
          )}
        </Button>
      </div>

      {/* Event chips */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border p-4">
        <span className="mr-1 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <SlidersHorizontal className="size-3.5" /> Events
        </span>
        {EVENT_TYPES.map((event: EventType) => {
          const active = filters.events.includes(event)
          return (
            <button
              key={event}
              type="button"
              aria-pressed={active}
              onClick={() => toggleEvent(event)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                active
                  ? 'border-primary/40 bg-primary/15 text-primary'
                  : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              <EventIcon event={event} className="size-3.5" />
              {EVENT_LABELS[event]}
            </button>
          )
        })}
      </div>

      {/* Severity toggles */}
      <div className="flex flex-wrap items-center gap-2 p-4">
        <span className="mr-1 text-xs font-medium text-muted-foreground">Severity</span>
        {SEVERITIES.map((severity) => {
          const active = filters.severities.includes(severity)
          return (
            <button
              key={severity}
              type="button"
              aria-pressed={active}
              onClick={() => toggleSeverity(severity)}
              className={cn(
                'inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                active
                  ? 'border-foreground/20 bg-secondary text-foreground'
                  : 'border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              <span className={cn('size-2 rounded-full', severityDot[severity])} aria-hidden="true" />
              {SEVERITY_LABELS[severity]}
            </button>
          )
        })}
      </div>
    </section>
  )
}
