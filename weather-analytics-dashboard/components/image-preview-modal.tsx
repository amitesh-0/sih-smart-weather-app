'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  X,
  Play,
  Pause,
  MapPin,
  Calendar,
  Layers,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Minimize2,
  Radio,
  Image as ImageIcon
} from 'lucide-react'
import { IngestedImage } from '@/app/api/images/route'
import { cn } from '@/lib/utils'

interface ImagePreviewModalProps {
  isOpen: boolean
  onClose: () => void
  initialCity?: string
  initialEvent?: string
}

export function ImagePreviewModal({
  isOpen,
  onClose,
  initialCity,
  initialEvent
}: ImagePreviewModalProps) {
  const [allImages, setAllImages] = useState<IngestedImage[]>([])
  const [loading, setLoading] = useState(true)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedCity, setSelectedCity] = useState<string>(initialCity || 'ALL')
  const [selectedEvent, setSelectedEvent] = useState<string>(initialEvent || 'ALL')
  const [isPlaying, setIsPlaying] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const thumbnailListRef = useRef<HTMLDivElement>(null)

  // Fetch images from API
  useEffect(() => {
    if (!isOpen) return

    setLoading(true)
    fetch('/api/images')
      .then((res) => res.json())
      .then((data) => {
        if (data.images && Array.isArray(data.images)) {
          setAllImages(data.images)
        }
      })
      .catch((err) => console.error('Failed to load images:', err))
      .finally(() => setLoading(false))
  }, [isOpen])

  // Sync initial filters when props change
  useEffect(() => {
    if (initialCity) setSelectedCity(initialCity)
    if (initialEvent) setSelectedEvent(initialEvent)
  }, [initialCity, initialEvent])

  // Filtered images list
  const filteredImages = allImages.filter((img) => {
    const matchCity =
      selectedCity === 'ALL' || img.city.toLowerCase() === selectedCity.toLowerCase()
    const matchEvent =
      selectedEvent === 'ALL' || img.event.toLowerCase() === selectedEvent.toLowerCase()
    return matchCity && matchEvent
  })

  // Ensure currentIndex stays within bounds
  useEffect(() => {
    if (currentIndex >= filteredImages.length) {
      setCurrentIndex(0)
    }
  }, [filteredImages.length, currentIndex])

  const currentImage = filteredImages[currentIndex] || null

  // Unique cities & events for filter tabs
  const cities = ['ALL', ...Array.from(new Set(allImages.map((i) => i.city))).sort()]
  const events = ['ALL', ...Array.from(new Set(allImages.map((i) => i.event))).sort()]

  const handleNext = useCallback(() => {
    if (filteredImages.length === 0) return
    setCurrentIndex((prev) => (prev + 1) % filteredImages.length)
    setZoom(1)
  }, [filteredImages.length])

  const handlePrev = useCallback(() => {
    if (filteredImages.length === 0) return
    setCurrentIndex((prev) => (prev - 1 + filteredImages.length) % filteredImages.length)
    setZoom(1)
  }, [filteredImages.length])

  // Auto-play slideshow (every 3 seconds)
  useEffect(() => {
    if (!isPlaying || filteredImages.length <= 1) return
    const timer = setInterval(() => {
      handleNext()
    }, 3000)
    return () => clearInterval(timer)
  }, [isPlaying, filteredImages.length, handleNext])

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') handleNext()
      else if (e.key === 'ArrowLeft') handlePrev()
      else if (e.key === 'Escape') onClose()
      else if (e.key === ' ') {
        e.preventDefault()
        setIsPlaying((p) => !p)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, handleNext, handlePrev, onClose])

  // Scroll active thumbnail into view
  useEffect(() => {
    if (!thumbnailListRef.current) return
    const activeThumb = thumbnailListRef.current.children[currentIndex] as HTMLElement
    if (activeThumb) {
      activeThumb.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'center'
      })
    }
  }, [currentIndex])

  if (!isOpen) return null

  const getEventBadgeClass = (eventStr: string) => {
    const e = eventStr.toLowerCase()
    if (e.includes('flood')) return 'bg-blue-500/15 text-blue-400 border-blue-500/30'
    if (e.includes('rain')) return 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30'
    if (e.includes('storm')) return 'bg-purple-500/15 text-purple-400 border-purple-500/30'
    if (e.includes('heat')) return 'bg-amber-500/15 text-amber-400 border-amber-500/30'
    return 'bg-pink-500/15 text-pink-400 border-pink-500/30'
  }

  return (
    <div
      className={cn(
        'fixed inset-0 z-50 flex flex-col bg-background/90 backdrop-blur-xl transition-all duration-200 animate-in fade-in',
        isFullscreen && 'bg-black'
      )}
    >
      {/* Top Header Controls */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-border/60 bg-card/60 px-6 backdrop-blur">
        <div className="flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary border border-primary/20">
            <ImageIcon className="size-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold tracking-tight text-foreground">
                Incident Media Preview
              </h2>
              <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-mono font-medium text-muted-foreground">
                {filteredImages.length} {filteredImages.length === 1 ? 'photo' : 'photos'}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Crowdsourced and sensor ground intelligence captured across regions
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {/* Zoom controls */}
          <div className="hidden items-center gap-1 rounded-lg border border-border/60 bg-muted/40 p-1 sm:flex">
            <button
              onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
              className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              title="Zoom Out"
            >
              <ZoomOut className="size-4" />
            </button>
            <span className="px-1 text-xs font-mono text-muted-foreground">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom((z) => Math.min(3, z + 0.25))}
              className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
              title="Zoom In"
            >
              <ZoomIn className="size-4" />
            </button>
            {zoom !== 1 && (
              <button
                onClick={() => setZoom(1)}
                className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                title="Reset Zoom"
              >
                <RotateCcw className="size-3.5" />
              </button>
            )}
          </div>

          {/* Slideshow button */}
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
              isPlaying
                ? 'border-primary/40 bg-primary/10 text-primary'
                : 'border-border/60 bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
            title="Toggle Slideshow (Spacebar)"
          >
            {isPlaying ? (
              <>
                <Pause className="size-3.5" /> Pause Auto-play
              </>
            ) : (
              <>
                <Play className="size-3.5" /> Auto-play
              </>
            )}
          </button>

          {/* Fullscreen toggle */}
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="rounded-lg border border-border/60 bg-muted/40 p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
          </button>

          {/* Close button */}
          <button
            onClick={onClose}
            className="rounded-lg border border-border/60 bg-muted/40 p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
            title="Close Preview (Escape)"
          >
            <X className="size-4.5" />
          </button>
        </div>
      </div>

      {/* Filter Tabs Bar */}
      <div className="flex shrink-0 items-center justify-between gap-4 overflow-x-auto border-b border-border/40 bg-muted/20 px-6 py-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">City:</span>
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {cities.slice(0, 10).map((c) => (
              <button
                key={c}
                onClick={() => {
                  setSelectedCity(c)
                  setCurrentIndex(0)
                }}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium transition-all',
                  selectedCity.toLowerCase() === c.toLowerCase()
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:bg-muted/80 hover:text-foreground'
                )}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Event:</span>
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {events.map((e) => (
              <button
                key={e}
                onClick={() => {
                  setSelectedEvent(e)
                  setCurrentIndex(0)
                }}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-all',
                  selectedEvent.toLowerCase() === e.toLowerCase()
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:bg-muted/80 hover:text-foreground'
                )}
              >
                {e}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Single Image Viewer Area */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden p-4 sm:p-8">
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 text-muted-foreground">
            <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            <p className="text-sm">Loading incident images...</p>
          </div>
        ) : filteredImages.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 text-center text-muted-foreground">
            <ImageIcon className="size-10 stroke-1" />
            <p className="text-base font-medium">No images match this filter</p>
            <p className="text-xs">Try selecting 'ALL' in cities or events.</p>
          </div>
        ) : (
          currentImage && (
            <div className="relative flex size-full max-w-5xl flex-col items-center justify-center">
              {/* Previous Image Button */}
              <button
                onClick={handlePrev}
                className="absolute left-2 top-1/2 z-20 -translate-y-1/2 rounded-full border border-border/60 bg-card/80 p-3 text-foreground shadow-xl backdrop-blur transition-all hover:scale-110 hover:bg-primary hover:text-primary-foreground focus:outline-none"
                title="Previous Image (Left Arrow)"
              >
                <ChevronLeft className="size-6" />
              </button>

              {/* Next Image Button */}
              <button
                onClick={handleNext}
                className="absolute right-2 top-1/2 z-20 -translate-y-1/2 rounded-full border border-border/60 bg-card/80 p-3 text-foreground shadow-xl backdrop-blur transition-all hover:scale-110 hover:bg-primary hover:text-primary-foreground focus:outline-none"
                title="Next Image (Right Arrow)"
              >
                <ChevronRight className="size-6" />
              </button>

              {/* The Active Image */}
              <div className="relative flex size-full items-center justify-center overflow-hidden rounded-2xl border border-border/60 bg-black/40 shadow-2xl">
                <img
                  src={currentImage.url}
                  alt={`${currentImage.event} in ${currentImage.city}`}
                  style={{ transform: `scale(${zoom})` }}
                  className="max-h-[68vh] max-w-full rounded-lg object-contain transition-transform duration-200"
                />

                {/* Overlaid Bottom Details Bar */}
                <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-border/40 bg-gradient-to-t from-black/90 via-black/70 to-transparent p-5 backdrop-blur-md">
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold uppercase tracking-wider',
                        getEventBadgeClass(currentImage.event)
                      )}
                    >
                      <Radio className="size-3" />
                      {currentImage.event}
                    </span>

                    <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
                      <MapPin className="size-4 text-primary" />
                      <span>{currentImage.city}</span>
                    </div>

                    {currentImage.date && (
                      <div className="flex items-center gap-1.5 text-xs text-white/70">
                        <Calendar className="size-3.5" />
                        <span>{currentImage.date}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs text-white/60">
                      ID: {currentImage.id || currentImage.filename.slice(0, 8)}
                    </span>
                    <span className="rounded-full bg-white/10 px-3 py-1 font-mono text-xs font-bold text-white shadow-sm backdrop-blur">
                      {currentIndex + 1} / {filteredImages.length}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )
        )}
      </div>

      {/* Bottom Thumbnail Strip Carousel */}
      {filteredImages.length > 0 && (
        <div className="shrink-0 border-t border-border/60 bg-card/70 px-6 py-3 backdrop-blur">
          <div
            ref={thumbnailListRef}
            className="flex items-center gap-3 overflow-x-auto py-1 scrollbar-thin scrollbar-thumb-muted-foreground/20"
          >
            {filteredImages.map((img, idx) => (
              <button
                key={img.filename}
                onClick={() => {
                  setCurrentIndex(idx)
                  setZoom(1)
                }}
                className={cn(
                  'group relative size-16 shrink-0 overflow-hidden rounded-lg border-2 transition-all',
                  idx === currentIndex
                    ? 'border-primary ring-2 ring-primary/40 scale-105 shadow-md'
                    : 'border-border/60 opacity-60 hover:opacity-100'
                )}
                title={`${img.city} (${img.event})`}
              >
                <img
                  src={img.url}
                  alt={img.filename}
                  className="size-full object-cover"
                  loading="lazy"
                />
                <span className="absolute inset-x-0 bottom-0 bg-black/70 py-0.5 text-[9px] font-medium text-white truncate px-1">
                  {img.city}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
