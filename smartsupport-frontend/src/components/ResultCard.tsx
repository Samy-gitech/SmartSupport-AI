import { motion } from 'framer-motion'
import { Clock, DollarSign, Zap, AlertCircle } from 'lucide-react'
import type { ModelResult, ModelName } from '../types'

const MODEL_META: Record<ModelName, { label: string; color: string; glow: string }> = {
  openai:  { label: 'OpenAI GPT-3.5',   color: 'border-indigo-500/30',  glow: 'rgba(99,102,241,0.1)' },
  gemini:  { label: 'Google Gemini',     color: 'border-blue-500/30',    glow: 'rgba(59,130,246,0.1)' },
  llama3:  { label: 'Llama 3 (Groq)',    color: 'border-amber-500/30',   glow: 'rgba(245,158,11,0.1)' },
}

const PRIORITY_COLORS = {
  High:   'bg-red-500/20 text-red-300 border-red-500/30',
  Medium: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  Low:    'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
}

const SENTIMENT_COLORS = {
  Negative: 'text-red-400',
  Neutral:  'text-slate-400',
  Positive: 'text-emerald-400',
}

interface ResultCardProps {
  model: ModelName
  result: ModelResult
  isPrimary?: boolean
}

export default function ResultCard({ model, result, isPrimary }: ResultCardProps) {
  const meta = MODEL_META[model]

  if (result.status === 'error' || result.status === 'no_key') {
    return (
      <div className={`glass-card p-5 border ${meta.color} opacity-60`}>
        <div className="text-xs font-bold text-slate-400 mb-3">{meta.label}</div>
        <div className="flex items-center gap-2 text-red-400">
          <AlertCircle className="w-4 h-4" />
          <span className="text-xs">{result.status === 'no_key' ? 'API key not provided' : 'Model error'}</span>
        </div>
      </div>
    )
  }

  const confPct = Math.round(result.confidence * 100)

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`glass-card p-5 border ${meta.color} ${isPrimary ? 'ring-1 ring-indigo-500/40' : ''}`}
      style={isPrimary ? { boxShadow: `0 0 30px ${meta.glow}` } : {}}
    >
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs font-bold text-slate-300">{meta.label}</span>
        {isPrimary && (
          <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/20">Primary</span>
        )}
      </div>

      <div className="space-y-2 text-xs">
        <div className="flex justify-between items-center">
          <span className="text-slate-500">Category</span>
          <span className="text-slate-200 font-medium text-right max-w-[60%]">{result.category}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-slate-500">Priority</span>
          <span className={`px-2 py-0.5 rounded-full border text-xs font-medium ${PRIORITY_COLORS[result.priority]}`}>
            {result.priority}
          </span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-slate-500">Sentiment</span>
          <span className={`font-medium ${SENTIMENT_COLORS[result.sentiment]}`}>{result.sentiment}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-slate-500">Confidence</span>
          <div className="flex items-center gap-2">
            <div className="w-16 h-1.5 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all"
                style={{ width: `${confPct}%` }}
              />
            </div>
            <span className="text-white font-bold w-8">{confPct}%</span>
          </div>
        </div>
      </div>

      <div className="flex gap-3 mt-4 pt-3 border-t border-white/5 text-xs text-slate-600">
        <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{result.response_time}s</span>
        <span className="flex items-center gap-1"><Zap className="w-3 h-3" />{result.token_usage}</span>
        <span className="flex items-center gap-1"><DollarSign className="w-3 h-3" />${result.estimated_cost.toFixed(5)}</span>
      </div>
    </motion.div>
  )
}
