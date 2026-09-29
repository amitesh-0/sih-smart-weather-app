// Domain types for the National Weather Big Data Analytics Platform.
// These mirror the shape expected from Person 3's REST API so the swap is trivial.

export type EventType =
  | 'flood'
  | 'cyclone'
  | 'heatwave'
  | 'heavy_rain'
  | 'landslide'
  | 'thunderstorm'
  | 'cloudburst'
  | 'drought'

export type Severity = 'low' | 'moderate' | 'severe' | 'extreme'

export type VerificationStatus =
  | 'verified'
  | 'pending'
  | 'unverified'
  | 'flagged'
  | 'escalated'

export interface WeatherReport {
  id: string
  event: EventType
  severity: Severity
  status: VerificationStatus
  /** 0-100 model trust score for the report */
  trustScore: number
  location: string
  state: string
  lat: number
  lng: number
  /** ISO timestamp */
  reportedAt: string
  source: string
  reporter: string
  description: string
  upvotes: number
}

export interface ReportFilters {
  from: string | null // ISO date (yyyy-mm-dd)
  to: string | null // ISO date (yyyy-mm-dd)
  events: EventType[]
  severities: Severity[]
  status: VerificationStatus | 'all'
  /** only used by the admin panel to isolate low-trust items */
  maxTrustScore?: number
  search?: string
}

export interface ReportsResponse {
  reports: WeatherReport[]
  total: number
  stats: {
    total: number
    verified: number
    pending: number
    flagged: number
    escalated: number
    avgTrust: number
    bySeverity: Record<Severity, number>
  }
}

export type ModerationAction = 'approve' | 'flag' | 'escalate'

// ---- Display metadata (labels + icons handled in components) ----

export const EVENT_LABELS: Record<EventType, string> = {
  flood: 'Flood',
  cyclone: 'Cyclone',
  heatwave: 'Heatwave',
  heavy_rain: 'Heavy Rain',
  landslide: 'Landslide',
  thunderstorm: 'Thunderstorm',
  cloudburst: 'Cloudburst',
  drought: 'Drought',
}

export const SEVERITY_LABELS: Record<Severity, string> = {
  low: 'Low',
  moderate: 'Moderate',
  severe: 'Severe',
  extreme: 'Extreme',
}

export const STATUS_LABELS: Record<VerificationStatus, string> = {
  verified: 'Verified',
  pending: 'Pending Review',
  unverified: 'Unverified',
  flagged: 'Flagged as Fake',
  escalated: 'Escalated to NDRF',
}

// Representative photo per weather condition. Shown in report detail views.
// Swap these for live API-provided image URLs later if the backend returns them.
export const EVENT_IMAGES: Record<EventType, string> = {
  flood: '/weather/flood.png',
  cyclone: '/weather/cyclone.png',
  heatwave: '/weather/heatwave.png',
  heavy_rain: '/weather/heavy_rain.png',
  landslide: '/weather/landslide.png',
  thunderstorm: '/weather/thunderstorm.png',
  cloudburst: '/weather/cloudburst.png',
  drought: '/weather/drought.png',
}

export const EVENT_TYPES = Object.keys(EVENT_LABELS) as EventType[]
export const SEVERITIES: Severity[] = ['low', 'moderate', 'severe', 'extreme']
export const STATUSES = Object.keys(STATUS_LABELS) as VerificationStatus[]
