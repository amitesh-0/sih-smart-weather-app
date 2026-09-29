import {
  CloudDrizzle,
  CloudLightning,
  CloudRain,
  Droplets,
  Mountain,
  Sun,
  Waves,
  Wind,
  type LucideIcon,
} from 'lucide-react'
import type { EventType } from '@/lib/types'

const ICONS: Record<EventType, LucideIcon> = {
  flood: Waves,
  cyclone: Wind,
  heatwave: Sun,
  heavy_rain: CloudRain,
  landslide: Mountain,
  thunderstorm: CloudLightning,
  cloudburst: CloudDrizzle,
  drought: Droplets,
}

export function EventIcon({ event, className }: { event: EventType; className?: string }) {
  const Icon = ICONS[event]
  return <Icon className={className} aria-hidden="true" />
}
