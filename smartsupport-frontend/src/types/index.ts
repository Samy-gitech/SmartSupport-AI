export type ModelName = 'openai' | 'gemini' | 'llama3'

export type TicketCategory =
  | 'Refund Request'
  | 'Delivery Issue'
  | 'Product Defect'
  | 'Payment Issue'
  | 'Account Issue'
  | 'General Inquiry'

export type Sentiment = 'Positive' | 'Neutral' | 'Negative'
export type Priority = 'Low' | 'Medium' | 'High'
export type EscalationStatus = 'Auto Resolved' | 'Escalate to Human Agent'

export interface ModelResult {
  model: ModelName
  category: TicketCategory
  priority: Priority
  sentiment: Sentiment
  response: string
  confidence: number
  response_time: number
  token_usage: number
  estimated_cost: number
  status: 'success' | 'error' | 'no_key'
  error_message?: string
  escalation: EscalationStatus
}

export interface RawScores {
  confidence: number
  speed: number
  cost: number
  quality: number
  total: number
}

export interface Recommendation {
  recommended_model: ModelName | null
  display_name: string
  reasoning: string
  scores: Record<ModelName, number>
  raw_scores: Record<ModelName, RawScores>
}

export interface AnalysisResponse {
  ticket_id: number
  query: string
  primary_model: ModelName
  primary_result: ModelResult
  all_results: Record<ModelName, ModelResult>
  recommendation: Recommendation
}

export interface ApiKeys {
  openaiKey: string
  geminiKey: string
  groqKey: string
}

export interface AnalyticsData {
  total_tickets: number
  category_distribution: Array<{ category: string; count: number }>
  sentiment_distribution: Array<{ sentiment: string; count: number }>
  model_performance: Array<{
    model_name: string
    avg_response_time: number
    avg_confidence: number
    avg_cost: number
    total_runs: number
  }>
  recent_tickets: Array<{
    id: number
    query: string
    primary_model: string
    created_at: string
    category: string
    priority: string
    sentiment: string
  }>
}
