import { motion } from 'framer-motion'
import { Award } from 'lucide-react'
import type { Recommendation, ModelName } from '../types'

interface RecommendationCardProps {
  recommendation: Recommendation
}

const MODEL_LABELS: Record<ModelName, string> = {
  openai: 'OpenAI GPT-3.5',
  gemini: 'Google Gemini',
  llama3: 'Llama 3 (Groq)',
}

const SCORE_COLORS = ['text-emerald-400', 'text-amber-400', 'text-slate-400']

export default function RecommendationCard({ recommendation }: RecommendationCardProps) {
  const sorted = Object.entries(recommendation.scores)
    .sort(([, a], [, b]) => b - a) as [ModelName, number][]

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card p-6 border border-emerald-500/20"
      style={{ boxShadow: '0 0 40px rgba(16,185,129,0.08)' }}
    >
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
          <Award className="w-5 h-5 text-emerald-400" />
        </div>
        <div>
          <h3 className="font-bold text-white">AI Recommendation</h3>
          <p className="text-xs text-slate-500">Based on quality, speed, and cost analysis</p>
        </div>
      </div>

      {recommendation.recommended_model ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Reasoning */}
          <div>
            <p className="text-sm text-slate-300 leading-relaxed mb-4">
              {recommendation.reasoning.replace(/\*\*/g, '')}
            </p>

            <div className="space-y-3">
              {sorted.map(([model, score], i) => (
                <div key={model} className="flex items-center gap-3">
                  <span className="text-xs text-slate-500 w-28">{MODEL_LABELS[model]}</span>
                  <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${score}%` }}
                      transition={{ delay: 0.1 * i, duration: 0.6 }}
                      className={`h-full rounded-full ${
                        i === 0 ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                        : i === 1 ? 'bg-gradient-to-r from-indigo-500 to-purple-500'
                        : 'bg-gradient-to-r from-slate-600 to-slate-500'
                      }`}
                    />
                  </div>
                  <span className={`text-xs font-bold w-12 text-right ${SCORE_COLORS[i]}`}>{score}/100</span>
                </div>
              ))}
            </div>
          </div>

          {/* Raw score breakdown for winner */}
          {recommendation.recommended_model && recommendation.raw_scores[recommendation.recommended_model] && (
            <div className="glass rounded-xl p-4">
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                {MODEL_LABELS[recommendation.recommended_model]} Breakdown
              </div>
              <div className="grid grid-cols-2 gap-3">
                {Object.entries(recommendation.raw_scores[recommendation.recommended_model]).filter(([k]) => k !== 'total').map(([key, value]) => (
                  <div key={key} className="text-center">
                    <div className="text-lg font-black text-emerald-400">{value}</div>
                    <div className="text-xs text-slate-600 capitalize">{key}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <p className="text-slate-500 text-sm">{recommendation.reasoning}</p>
      )}
    </motion.div>
  )
}
