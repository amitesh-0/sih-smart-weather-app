'use client'

import { useState } from 'react'
import { Loader2, RefreshCw, Image as ImageIcon } from 'lucide-react'
import { AppShell } from '@/components/app-shell'
import { FilterBar } from '@/components/filter-bar'
import { StatsRow } from '@/components/stats-row'
import { ReportsTable } from '@/components/reports-table'
import { ImagePreviewModal } from '@/components/image-preview-modal'
import { Button } from '@/components/ui/button'
import { useReportFilters, useReports } from '@/lib/use-reports'

export default function DashboardPage() {
  const controller = useReportFilters()
  const { reports, stats, total, isLoading, isValidating, refresh } = useReports(controller.filters)

  const [isImageModalOpen, setIsImageModalOpen] = useState(false)
  const [previewCity, setPreviewCity] = useState('ALL')
  const [previewEvent, setPreviewEvent] = useState('ALL')

  const handleOpenPreview = (city?: string, event?: string) => {
    setPreviewCity(city || 'ALL')
    setPreviewEvent(event || 'ALL')
    setIsImageModalOpen(true)
  }

  return (
    <AppShell>
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-balance text-xl font-semibold tracking-tight">
              National Weather Event Feed
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Crowdsourced and sensor weather reports across India, ranked by model trust score.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isValidating && (
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" /> Updating
              </span>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleOpenPreview()}
              className="gap-1.5 border-primary/30 bg-primary/10 text-primary hover:bg-primary/20"
            >
              <ImageIcon className="size-4" /> Ground Media Preview
            </Button>
            <Button variant="outline" size="sm" onClick={() => refresh()}>
              <RefreshCw /> Refresh
            </Button>
          </div>
        </div>

        <StatsRow stats={stats} loading={isLoading} />

        <FilterBar controller={controller} />

        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing <span className="font-medium text-foreground tabular-nums">{total}</span> report
            {total === 1 ? '' : 's'}
          </p>
        </div>

        <ReportsTable
          reports={reports}
          loading={isLoading}
          onOpenImagePreview={handleOpenPreview}
        />

        {/* Ingested Ground Media One-by-One Preview Modal */}
        <ImagePreviewModal
          isOpen={isImageModalOpen}
          onClose={() => setIsImageModalOpen(false)}
          initialCity={previewCity}
          initialEvent={previewEvent}
        />
      </div>
    </AppShell>
  )
}
