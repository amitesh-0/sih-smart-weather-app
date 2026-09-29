'use client'

import { useCallback, useMemo, useState } from 'react'
import useSWR from 'swr'
import { fetchReports, moderateReport, reportsKey } from './api'
import type { EventType, ModerationAction, ReportFilters, Severity, VerificationStatus } from './types'

export const DEFAULT_FILTERS: ReportFilters = {
  from: null,
  to: null,
  events: [],
  severities: [],
  status: 'all',
  search: '',
}

/**
 * Central filter state. Any control that calls one of the setters triggers a
 * new SWR key, which refetches and updates every screen bound to `useReports`.
 */
export function useReportFilters(initial?: Partial<ReportFilters>) {
  const [filters, setFilters] = useState<ReportFilters>({ ...DEFAULT_FILTERS, ...initial })

  const setDateRange = useCallback((from: string | null, to: string | null) => {
    setFilters((f) => ({ ...f, from, to }))
  }, [])

  const toggleEvent = useCallback((event: EventType) => {
    setFilters((f) => ({
      ...f,
      events: f.events.includes(event) ? f.events.filter((e) => e !== event) : [...f.events, event],
    }))
  }, [])

  const toggleSeverity = useCallback((severity: Severity) => {
    setFilters((f) => ({
      ...f,
      severities: f.severities.includes(severity)
        ? f.severities.filter((s) => s !== severity)
        : [...f.severities, severity],
    }))
  }, [])

  const setStatus = useCallback((status: VerificationStatus | 'all') => {
    setFilters((f) => ({ ...f, status }))
  }, [])

  const setSearch = useCallback((search: string) => {
    setFilters((f) => ({ ...f, search }))
  }, [])

  const reset = useCallback((initialFilters?: Partial<ReportFilters>) => {
    setFilters({ ...DEFAULT_FILTERS, ...initialFilters })
  }, [])

  const activeCount = useMemo(() => {
    let n = 0
    if (filters.from || filters.to) n++
    n += filters.events.length
    n += filters.severities.length
    if (filters.status !== 'all') n++
    if (filters.search) n++
    return n
  }, [filters])

  return {
    filters,
    setFilters,
    setDateRange,
    toggleEvent,
    toggleSeverity,
    setStatus,
    setSearch,
    reset,
    activeCount,
  }
}

/** Data hook — bound to the active filters. Refetches whenever they change. */
export function useReports(filters: ReportFilters) {
  const { data, error, isLoading, isValidating, mutate } = useSWR(
    reportsKey(filters),
    () => fetchReports(filters),
    { keepPreviousData: true, revalidateOnFocus: false },
  )

  const moderate = useCallback(
    async (id: string, action: ModerationAction) => {
      await moderateReport(id, action)
      await mutate()
    },
    [mutate],
  )

  return {
    reports: data?.reports ?? [],
    stats: data?.stats,
    total: data?.total ?? 0,
    error,
    isLoading,
    isValidating,
    refresh: mutate,
    moderate,
  }
}
