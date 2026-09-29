import { generateReports } from './mock-data'
import type {
  ModerationAction,
  ReportFilters,
  ReportsResponse,
  Severity,
  VerificationStatus,
  WeatherReport,
} from './types'

/**
 * ============================================================================
 *  API LAYER  —  single seam between the frontend and Person 3's REST API.
 * ----------------------------------------------------------------------------
 *  Right now this runs against an in-memory mock store so the whole UI works
 *  end to end. To go live, flip USE_MOCK to false and set NEXT_PUBLIC_API_URL.
 *  The function signatures below never change, so nothing in the components
 *  needs to be touched during the swap.
 * ============================================================================
 */

const USE_MOCK = false
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? ''

// In-memory store — moderation actions mutate this during the session.
let store: WeatherReport[] | null = null
function getStore() {
  if (!store) store = generateReports()
  return store
}

function computeStats(all: WeatherReport[]): ReportsResponse['stats'] {
  const bySeverity: Record<Severity, number> = { low: 0, moderate: 0, severe: 0, extreme: 0 }
  let verified = 0
  let pending = 0
  let flagged = 0
  let escalated = 0
  let trustSum = 0

  for (const r of all) {
    bySeverity[r.severity]++
    trustSum += r.trustScore
    if (r.status === 'verified') verified++
    else if (r.status === 'pending' || r.status === 'unverified') pending++
    else if (r.status === 'flagged') flagged++
    else if (r.status === 'escalated') escalated++
  }

  return {
    total: all.length,
    verified,
    pending,
    flagged,
    escalated,
    avgTrust: all.length ? Math.round(trustSum / all.length) : 0,
    bySeverity,
  }
}

function applyFilters(all: WeatherReport[], f: ReportFilters): WeatherReport[] {
  return all.filter((r) => {
    if (f.from && r.reportedAt < new Date(f.from).toISOString()) return false
    if (f.to) {
      // include the whole "to" day
      const end = new Date(f.to)
      end.setHours(23, 59, 59, 999)
      if (new Date(r.reportedAt) > end) return false
    }
    if (f.events.length && !f.events.includes(r.event)) return false
    if (f.severities.length && !f.severities.includes(r.severity)) return false
    if (f.status !== 'all' && r.status !== f.status) return false
    if (typeof f.maxTrustScore === 'number' && r.trustScore > f.maxTrustScore) return false
    if (f.search) {
      const q = f.search.toLowerCase()
      const hay = `${r.id} ${r.location} ${r.state} ${r.description} ${r.reporter} ${r.source}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
}

function delay(ms: number) {
  return new Promise((res) => setTimeout(res, ms))
}

// ---------------------------------------------------------------------------
//  Public API
// ---------------------------------------------------------------------------

export async function fetchReports(filters: ReportFilters): Promise<ReportsResponse> {
  if (USE_MOCK) {
    await delay(280) // simulate network latency so loading states are visible
    const all = getStore()
    const filtered = applyFilters(all, filters)
    return {
      reports: filtered,
      total: filtered.length,
      // stats reflect the filtered set for the visible dashboard
      stats: computeStats(filtered),
    }
  }

  const res = await fetch(`${API_URL}/reports?${filtersToQuery(filters)}`)
  if (!res.ok) throw new Error(`Failed to load reports: ${res.status}`)
  return res.json()
}

export async function moderateReport(id: string, action: ModerationAction): Promise<WeatherReport> {
  const nextStatus: VerificationStatus =
    action === 'approve' ? 'verified' : action === 'flag' ? 'flagged' : 'escalated'

  if (USE_MOCK) {
    await delay(220)
    const all = getStore()
    const target = all.find((r) => r.id === id)
    if (!target) throw new Error(`Report ${id} not found`)
    target.status = nextStatus
    if (action === 'approve') target.trustScore = Math.max(target.trustScore, 82)
    return { ...target }
  }

  const res = await fetch(`${API_URL}/reports/${id}/moderate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action }),
  })
  if (!res.ok) throw new Error(`Moderation failed: ${res.status}`)
  return res.json()
}

// Serialize filters into a query string for the real REST API.
export function filtersToQuery(f: ReportFilters): string {
  const p = new URLSearchParams()
  if (f.from) p.set('from', f.from)
  if (f.to) p.set('to', f.to)
  if (f.events.length) p.set('events', f.events.join(','))
  if (f.severities.length) p.set('severities', f.severities.join(','))
  if (f.status !== 'all') p.set('status', f.status)
  if (typeof f.maxTrustScore === 'number') p.set('maxTrustScore', String(f.maxTrustScore))
  if (f.search) p.set('search', f.search)
  return p.toString()
}

/** Stable SWR cache key derived from the active filters. */
export function reportsKey(f: ReportFilters): [string, string] {
  return ['reports', JSON.stringify(f)]
}
