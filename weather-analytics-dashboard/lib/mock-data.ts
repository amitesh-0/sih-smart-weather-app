import type { EventType, Severity, VerificationStatus, WeatherReport } from './types'

const STATES: Array<[string, string, number, number]> = [
  ['Mumbai', 'Maharashtra', 19.076, 72.877],
  ['Chennai', 'Tamil Nadu', 13.0827, 80.2707],
  ['Kolkata', 'West Bengal', 22.5726, 88.3639],
  ['Guwahati', 'Assam', 26.1445, 91.7362],
  ['Kochi', 'Kerala', 9.9312, 76.2673],
  ['Visakhapatnam', 'Andhra Pradesh', 17.6868, 83.2185],
  ['Shimla', 'Himachal Pradesh', 31.1048, 77.1734],
  ['Jaipur', 'Rajasthan', 26.9124, 75.7873],
  ['Bhubaneswar', 'Odisha', 20.2961, 85.8245],
  ['Patna', 'Bihar', 25.5941, 85.1376],
  ['Dehradun', 'Uttarakhand', 30.3165, 78.0322],
  ['Ahmedabad', 'Gujarat', 23.0225, 72.5714],
]

const SOURCES = ['Citizen App', 'IMD Sensor', 'Twitter/X', 'NDRF Field Unit', 'District Control Room', 'IoT Gateway']
const REPORTERS = ['A. Sharma', 'R. Iyer', 'M. Das', 'S. Nair', 'K. Reddy', 'P. Bose', 'V. Singh', 'Automated']

const DESCRIPTIONS: Record<EventType, string[]> = {
  flood: ['Waterlogging up to 4ft near the low-lying zone', 'River breached embankment overnight', 'Streets submerged, vehicles stranded'],
  cyclone: ['Wind gusts exceeding 110 km/h reported', 'Landfall expected within 12 hours', 'Coastal evacuation underway'],
  heatwave: ['Ground temperature crossed 47°C', 'Multiple heat-stroke cases at local hospital', 'Power grid strained by demand'],
  heavy_rain: ['200mm rainfall in last 6 hours', 'Continuous downpour since dawn', 'Visibility dropped below 50m'],
  landslide: ['Hillside slip blocking NH route', 'Debris flow near residential slope', 'Cracks widening on the ridge'],
  thunderstorm: ['Frequent lightning strikes observed', 'Squall damaged temporary structures', 'Hailstones the size of marbles'],
  cloudburst: ['Sudden intense rainfall in narrow valley', 'Flash flood surge downstream', 'Bridge approach washed away'],
  drought: ['Reservoir at 12% capacity', 'Standing crops wilting across district', 'Tanker supply rationed'],
}

const EVENTS: EventType[] = ['flood', 'cyclone', 'heatwave', 'heavy_rain', 'landslide', 'thunderstorm', 'cloudburst', 'drought']
const SEVERITIES: Severity[] = ['low', 'moderate', 'severe', 'extreme']

// Deterministic pseudo-random so the dataset is stable between renders.
function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 9301 + 49297) % 233280
    return s / 233280
  }
}

function statusFromTrust(trust: number, rand: () => number): VerificationStatus {
  if (trust >= 80) return 'verified'
  if (trust >= 55) return rand() > 0.5 ? 'pending' : 'verified'
  if (trust >= 35) return 'pending'
  // low trust items are the moderation queue
  const r = rand()
  if (r > 0.75) return 'flagged'
  if (r > 0.5) return 'escalated'
  return 'unverified'
}

export function generateReports(count = 140): WeatherReport[] {
  const rand = seeded(42)
  const now = Date.now()
  const reports: WeatherReport[] = []

  for (let i = 0; i < count; i++) {
    const [city, state, lat, lng] = STATES[Math.floor(rand() * STATES.length)]
    const event = EVENTS[Math.floor(rand() * EVENTS.length)]
    const severity = SEVERITIES[Math.floor(rand() * SEVERITIES.length)]
    const trustScore = Math.floor(rand() * 100)
    const status = statusFromTrust(trustScore, rand)
    const daysAgo = Math.floor(rand() * 30)
    const hoursAgo = Math.floor(rand() * 24)
    const reportedAt = new Date(now - daysAgo * 864e5 - hoursAgo * 36e5).toISOString()
    const descs = DESCRIPTIONS[event]

    reports.push({
      id: `WR-${(1000 + i).toString()}`,
      event,
      severity,
      status,
      trustScore,
      location: city,
      state,
      lat,
      lng,
      reportedAt,
      source: SOURCES[Math.floor(rand() * SOURCES.length)],
      reporter: REPORTERS[Math.floor(rand() * REPORTERS.length)],
      description: descs[Math.floor(rand() * descs.length)],
      upvotes: Math.floor(rand() * 340),
    })
  }

  return reports.sort((a, b) => +new Date(b.reportedAt) - +new Date(a.reportedAt))
}
