import { motion } from 'framer-motion'
import { BarChart2 } from 'lucide-react'
import type { ModelResult, ModelName } from '../types'

interface ComparisonTableProps {
  results: Record<ModelName, ModelResult>
}

const MODEL_LABELS: Record<ModelName, string> = {
  openai: 'OpenAI GPT-3.5',
  gemini: 'Google Gemini',
  llama3: 'Llama 3 (Groq)',
}

const PRIORITY_BADGE = {
  High:   'bg-red-500/20 text-red-300',
  Medium: 'bg-amber-500/20 text-amber-300',
  Low:    'bg-emerald-500/20 text-emerald-300',
}

const SENTIMENT_COLOR = {
  Negative: 'text-red-400',
  Neutral: 'text-slate-400',
  Positive: 'text-emerald-400',
}

export default function ComparisonTable({ results }: ComparisonTableProps) {
  const models: ModelName[] = ['openai', 'gemini', 'llama3']

  const fastest = models
    .filter(m => results[m].status === 'success')
    .reduce((a, b) => results[a].response_time < results[b].response_time ? a : b, 'openai' as ModelName)

  const cheapest = models
    .filter(m => results[m].status === 'success')
    .reduce((a, b) => results[a].estimated_cost < results[b].estimated_cost ? a : b, 'openai' as ModelName)

  const highestConf = models
    .filter(m => results[m].status === 'success')
    .reduce((a, b) => results[a].confidence > results[b].confidence ? a : b, 'openai' as ModelName)

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card border border-white/8 overflow-hidden"
    >
      <div className="flex items-center gap-2 px-6 py-4 border-b border-white/5">
        <BarChart2 className="w-4 h-4 text-indigo-400" />
        <h3 className="font-bold text-white">Model Comparison</h3>
        <span className="text-xs text-slate-500 ml-auto">All models ran in parallel</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/5">
              <th className="text-left px-6 py-3 text-xs text-slate-500 font-semibold uppercase tracking-wider w-36">Metric</th>
              {models.map(m => (
                <th key={m} className="px-4 py-3 text-center text-xs font-bold text-slate-300">
                  {MODEL_LABELS[m]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {/* Category */}
            <tr className="hover:bg-white/2 transition-colors">
              <td className="px-6 py-3 text-xs text-slate-500 font-medium">Category</td>
              {models.map(m => (
                <td key={m} className="px-4 py-3 text-center text-xs text-slate-200">
                  {results[m].status === 'success' ? results[m].category : '—'}
                </td>
              ))}
            </tr>
            {/* Priority */}
            <tr className="hover:bg-white/2 transition-colors">
              <td className="px-6 py-3 text-xs text-slate-500 font-medium">Priority</td>
              {models.map(m => (
                <td key={m} className="px-4 py-3 text-center">
                  {results[m].status === 'success' ? (
                    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${PRIORITY_BADGE[results[m].priority]}`}>
                      {results[m].priority}
                    </span>
                  ) : '—'}
                </td>
              ))}
            </tr>
            {/* Sentiment */}
            <tr className="hover:bg-white/2 transition-colors">
              <td className="px-6 py-3 text-xs text-slate-500 font-medium">Sentiment</td>
              {models.map(m => (
                <td key={m} className={`px-4 py-3 text-center text-xs font-medium ${results[m].status === 'success' ? SENTIMENT_COLOR[results[m].sentiment] : 'text-slate-600'}`}>
                  {results[m].status === 'success' ? results[m].sentiment : '—'}
                </td>
              ))}
            </tr>
            {/* Confidence */}
            <tr className="hover:bg-white/2 transition-colors">
              <td className="px-6 py-3 text-xs text-slate-500 font-medium">Confidence</td>
              {models.map(m => (
                <td key={m} className="px-4 py-3 text-center">
                  {results[m].status === 'success' ? (
                    <div className="flex flex-col items-center gap-1">
                      <span className={`text-xs font-bold ${m === highestConf ? 'text-emerald-400' : 'text-white'}`}>
                        {Math.round(results[m].confidence * 100)}%
                      </span>
                      <div className="w-16 h-1 bg-white/10 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full" style={{ width: `${results[m].confidence * 100}%` }} />
                      </div>
                    </div>
                  ) : '—'}
                </td>
              ))}
            </tr>
            {/* Response Time */}
            <tr className="hover:bg-white/2 transition-colors">
              <td className="px-6 py-3 text-xs text-slate-500 font-medium">Response Time</td>
              {models.map(m => (
                <td key={m} className={`px-4 py-3 text-center text-xs font-bold ${m === fastest ? 'text-emerald-400' : 'text-slate-300'}`}>
                  {results[m].status === 'success' ? `${results[m].response_time}s` : '—'}
                  {m === fastest && results[m].status === 'success' && (
                    <span className="ml-1 text-xs opacity-60">⚡</span>
                  )}
                </td>
              ))}
            </tr>
            {/* Token Usage */}
            <tr className="hover:bg-white/2 transition-colors">
              <td className="px-6 py-3 text-xs text-slate-500 font-medium">Token Usage</td>
              {models.map(m => (
                <td key={m} className="px-4 py-3 text-center text-xs text-slate-300">
                  {results[m].status === 'success' ? results[m].token_usage.toLocaleString() : '—'}
                </td>
              ))}
            </tr>
            {/* Estimated Cost */}
            <tr className="hover:bg-white/2 transition-colors">
              <td className="px-6 py-3 text-xs text-slate-500 font-medium">Est. Cost</td>
              {models.map(m => (
                <td key={m} className={`px-4 py-3 text-center text-xs font-bold ${m === cheapest ? 'text-emerald-400' : 'text-slate-300'}`}>
                  {results[m].status === 'success' ? `$${results[m].estimated_cost.toFixed(5)}` : '—'}
                  {m === cheapest && results[m].status === 'success' && (
                    <span className="ml-1 text-xs opacity-60">💰</span>
                  )}
                </td>
              ))}
            </tr>
            {/* Escalation */}
            <tr className="hover:bg-white/2 transition-colors">
              <td className="px-6 py-3 text-xs text-slate-500 font-medium">Resolution</td>
              {models.map(m => (
                <td key={m} className="px-4 py-3 text-center">
                  {results[m].status === 'success' ? (
                    <span className={`inline-block text-xs font-medium ${results[m].escalation === 'Escalate to Human Agent' ? 'text-red-400' : 'text-emerald-400'}`}>
                      {results[m].escalation}
                    </span>
                  ) : '—'}
                </td>
              ))}
            </tr>
            {/* Response preview */}
            <tr className="hover:bg-white/2 transition-colors">
              <td className="px-6 py-3 text-xs text-slate-500 font-medium align-top pt-4">Response</td>
              {models.map(m => (
                <td key={m} className="px-4 py-3 text-xs text-slate-400 max-w-xs align-top leading-relaxed">
                  {results[m].status === 'success' ? results[m].response.slice(0, 120) + '…' : (
                    <span className="text-slate-600">{results[m].error_message?.slice(0, 80) || 'Unavailable'}</span>
                  )}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </motion.div>
  )
}
