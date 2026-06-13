import type { AnalysisResponse, ApiKeys, ModelName, AnalyticsData } from '../types'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function analyzeTicket(
  query: string,
  primaryModel: ModelName,
  keys: ApiKeys,
  demoMode: boolean = false
): Promise<AnalysisResponse> {
  const res = await fetch(`${BASE_URL}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query,
      primaryModel,
      demoMode,
      openaiKey: keys.openaiKey,
      geminiKey: keys.geminiKey,
      groqKey: keys.groqKey,
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }))
    throw new Error(err.error || 'Analysis failed')
  }
  return res.json()
}

export async function fetchAnalytics(): Promise<AnalyticsData> {
  const res = await fetch(`${BASE_URL}/api/analytics`)
  if (!res.ok) throw new Error('Failed to fetch analytics')
  return res.json()
}

export function getReportUrl(): string {
  return `${BASE_URL}/api/report/download`
}

export async function checkHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${BASE_URL}/api/health`, { signal: AbortSignal.timeout(3000) })
    return res.ok
  } catch {
    return false
  }
}