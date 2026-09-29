import { cn } from '@/lib/utils'
import {
  SEVERITY_LABELS,
  STATUS_LABELS,
  type Severity,
  type VerificationStatus,
} from '@/lib/types'

const severityStyles: Record<Severity, string> = {
  low: 'bg-severity-low/15 text-severity-low border-severity-low/30',
  moderate: 'bg-severity-moderate/15 text-severity-moderate border-severity-moderate/30',
  severe: 'bg-severity-severe/15 text-severity-severe border-severity-severe/30',
  extreme: 'bg-severity-extreme/15 text-severity-extreme border-severity-extreme/30',
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium',
        severityStyles[severity],
      )}
    >
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {SEVERITY_LABELS[severity]}
    </span>
  )
}

const statusStyles: Record<VerificationStatus, string> = {
  verified: 'bg-verified/15 text-verified border-verified/30',
  pending: 'bg-pending/15 text-pending border-pending/30',
  unverified: 'bg-muted text-muted-foreground border-border',
  flagged: 'bg-destructive/15 text-destructive border-destructive/30',
  escalated: 'bg-severity-severe/15 text-severity-severe border-severity-severe/30',
}

export function StatusBadge({ status }: { status: VerificationStatus }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        statusStyles[status],
      )}
    >
      {STATUS_LABELS[status]}
    </span>
  )
}

export function TrustScore({ score, className }: { score: number; className?: string }) {
  const tone =
    score >= 80
      ? 'text-verified'
      : score >= 50
        ? 'text-severity-moderate'
        : score >= 35
          ? 'text-severity-severe'
          : 'text-destructive'
  const barTone =
    score >= 80
      ? 'bg-verified'
      : score >= 50
        ? 'bg-severity-moderate'
        : score >= 35
          ? 'bg-severity-severe'
          : 'bg-destructive'

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <div className="h-1.5 w-14 overflow-hidden rounded-full bg-muted">
        <div className={cn('h-full rounded-full', barTone)} style={{ width: `${score}%` }} />
      </div>
      <span className={cn('font-mono text-xs tabular-nums', tone)}>{score}</span>
    </div>
  )
}
