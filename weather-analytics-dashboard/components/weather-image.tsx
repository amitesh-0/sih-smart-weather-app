import Image from 'next/image'
import { EVENT_IMAGES, EVENT_LABELS, type EventType } from '@/lib/types'
import { cn } from '@/lib/utils'

interface WeatherImageProps {
  event: EventType
  /**
   * Optional live image URL from the weather API. If provided it wins over the
   * built-in representative image, so the backend can supply real photos later.
   */
  src?: string | null
  location?: string
  className?: string
  /** Show the event label overlaid on the bottom of the image. */
  caption?: boolean
}

export function WeatherImage({ event, src, location, className, caption }: WeatherImageProps) {
  const source = src || EVENT_IMAGES[event]
  const label = EVENT_LABELS[event]

  return (
    <div className={cn('relative overflow-hidden rounded-lg border border-border bg-muted', className)}>
      <Image
        src={source || '/placeholder.svg'}
        alt={location ? `${label} conditions near ${location}` : `${label} conditions`}
        fill
        sizes="(max-width: 640px) 100vw, 320px"
        className="object-cover"
      />
      {caption && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background/85 to-transparent px-3 pb-2 pt-6">
          <span className="text-xs font-medium text-foreground">{label}</span>
          {location && <span className="block text-[11px] text-muted-foreground">{location}</span>}
        </div>
      )}
    </div>
  )
}
