import type { AnalysisResponse, AnalyticsData } from '../types'

export const DEMO_QUERIES = [
  "My order has not arrived and I want a refund.",
  "I was charged twice for my subscription this month.",
  "The product I received is completely broken and unusable.",
  "I cannot log into my account, password reset isn't working.",
  "When will my delivery arrive? It's been 2 weeks.",
  "How do I upgrade my plan to premium?",
]

export function generateMockResult(query: string, primaryModel: 'openai' | 'gemini' | 'llama3'): AnalysisResponse {
  const isRefund = query.toLowerCase().includes('refund')
  const isDelivery = query.toLowerCase().includes('delivery') || query.toLowerCase().includes('order') || query.toLowerCase().includes('arrive')
  const isPayment = query.toLowerCase().includes('charged') || query.toLowerCase().includes('payment')
  const isProduct = query.toLowerCase().includes('broken') || query.toLowerCase().includes('defect')
  const isAccount = query.toLowerCase().includes('account') || query.toLowerCase().includes('login')
  const isNegative = query.toLowerCase().includes('not') || query.toLowerCase().includes("can't") || query.toLowerCase().includes('broken') || query.toLowerCase().includes('charged twice')

  const category = isRefund ? 'Refund Request'
    : isPayment ? 'Payment Issue'
    : isDelivery ? 'Delivery Issue'
    : isProduct ? 'Product Defect'
    : isAccount ? 'Account Issue'
    : 'General Inquiry'

  const sentiment = isNegative ? 'Negative' : 'Neutral'
  const priority = (isNegative && (isRefund || isPayment)) ? 'High'
    : isNegative ? 'Medium'
    : 'Low'

  const makeResult = (model: 'openai' | 'gemini' | 'llama3', rt: number, conf: number, cost: number) => ({
    model,
    category: category as any,
    priority: priority as any,
    sentiment: sentiment as any,
    response: `Thank you for reaching out to us. We sincerely apologize for the inconvenience you've experienced regarding your ${category.toLowerCase()}. Our support team has been notified and will prioritize your case. You can expect a resolution within 24-48 hours — we appreciate your patience.`,
    confidence: conf,
    response_time: rt,
    token_usage: Math.floor(rt * 200 + 150),
    estimated_cost: cost,
    status: 'success' as const,
    escalation: priority === 'High' ? 'Escalate to Human Agent' as const : 'Auto Resolved' as const,
  })

  const results = {
    openai: makeResult('openai', 1.24, 0.91, 0.000892),
    gemini: makeResult('gemini', 0.87, 0.88, 0.000234),
    llama3: makeResult('llama3', 0.43, 0.83, 0.000087),
  }

  return {
    ticket_id: Math.floor(Math.random() * 1000) + 1,
    query,
    primary_model: primaryModel,
    primary_result: results[primaryModel],
    all_results: results,
    recommendation: {
      recommended_model: 'gemini',
      display_name: 'Google Gemini',
      reasoning: '**Google Gemini** is recommended due to lowest operational cost and fastest response time while maintaining high-quality customer support responses. (overall score: 87.3/100)',
      scores: { openai: 74.2, gemini: 87.3, llama3: 82.1 },
      raw_scores: {
        openai: { confidence: 91, speed: 45, cost: 38, quality: 88, total: 74.2 },
        gemini: { confidence: 88, speed: 78, cost: 92, quality: 86, total: 87.3 },
        llama3: { confidence: 83, speed: 97, cost: 98, quality: 72, total: 82.1 },
      },
    },
  }
}

export function generateMockAnalytics(): AnalyticsData {
  return {
    total_tickets: 247,
    category_distribution: [
      { category: 'Delivery Issue', count: 72 },
      { category: 'Refund Request', count: 58 },
      { category: 'Product Defect', count: 41 },
      { category: 'Payment Issue', count: 35 },
      { category: 'Account Issue', count: 28 },
      { category: 'General Inquiry', count: 13 },
    ],
    sentiment_distribution: [
      { sentiment: 'Negative', count: 138 },
      { sentiment: 'Neutral', count: 74 },
      { sentiment: 'Positive', count: 35 },
    ],
    model_performance: [
      { model_name: 'openai', avg_response_time: 1.24, avg_confidence: 0.91, avg_cost: 0.000892, total_runs: 247 },
      { model_name: 'gemini', avg_response_time: 0.87, avg_confidence: 0.88, avg_cost: 0.000234, total_runs: 247 },
      { model_name: 'llama3', avg_response_time: 0.43, avg_confidence: 0.83, avg_cost: 0.000087, total_runs: 247 },
    ],
    recent_tickets: Array.from({ length: 8 }, (_, i) => ({
      id: i + 1,
      query: DEMO_QUERIES[i % DEMO_QUERIES.length],
      primary_model: ['gemini', 'openai', 'llama3'][i % 3],
      created_at: new Date(Date.now() - i * 3600000).toISOString(),
      category: ['Delivery Issue', 'Refund Request', 'Product Defect', 'Payment Issue'][i % 4],
      priority: ['High', 'Medium', 'Low', 'High'][i % 4],
      sentiment: ['Negative', 'Neutral', 'Negative', 'Positive'][i % 4],
    })),
  }
}
