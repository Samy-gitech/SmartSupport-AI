import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Send, ChevronDown, Sparkles, AlertTriangle,
  CheckCircle, User, Clock, DollarSign, Zap, Brain,
  MessageSquare, Copy, Check,
  KeyRound, Eye, EyeOff, BarChart2
} from 'lucide-react'
import type { AnalysisResponse, ModelName, ApiKeys } from '../types'
import { analyzeTicket, getReportUrl } from '../lib/api'
import { generateMockResult, DEMO_QUERIES } from '../data/mock'
import ComparisonTable from '../components/ComparisonTable'
import RecommendationCard from '../components/RecommendationCard'
import ResultCard from '../components/ResultCard'

interface DashboardProps {
  onNavigate: (page: string) => void
}

const MODEL_OPTIONS: { value: ModelName; label: string; desc: string }[] = [
  { value: 'gemini', label: 'Google Gemini', desc: 'Fast & cost-effective' },
  { value: 'openai', label: 'OpenAI GPT-3.5', desc: 'Highest quality' },
  { value: 'llama3', label: 'Llama 3 (Groq)', desc: 'Ultra-fast inference' },
]

export default function DashboardPage({ onNavigate }: DashboardProps) {
  const [query, setQuery] = useState('')
  const [primaryModel, setPrimaryModel] = useState<ModelName>('gemini')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<AnalysisResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showKeys, setShowKeys] = useState(false)
  const [showKeyValues, setShowKeyValues] = useState({ openai: false, gemini: false, groq: false })
  const [apiKeys, setApiKeys] = useState<ApiKeys>({ openaiKey: '', geminiKey: '', groqKey: '' })
  const [demoMode, setDemoMode] = useState(true)
  const [copied, setCopied] = useState('')

  const handleAnalyze = useCallback(async () => {
    if (!query.trim()) return
    setLoading(true)
    setError(null)
    setResult(null)

    try {
      if (demoMode) {
        await new Promise(r => setTimeout(r, 1800))
        setResult(generateMockResult(query, primaryModel))
      } else {
        const res = await analyzeTicket(query, primaryModel, apiKeys)
        setResult(res)
      }
    } catch (e: any) {
      setError(e.message || 'Analysis failed. Enable Demo Mode or check your API keys.')
    } finally {
      setLoading(false)
    }
  }, [query, primaryModel, apiKeys, demoMode])

  const copyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text)
    setCopied(id)
    setTimeout(() => setCopied(''), 2000)
  }

  const primaryResult = result?.primary_result

  return (
    <div className="min-h-screen bg-[#060B18] text-white">
      {/* Top bar */}
      <div className="border-b border-white/5 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="font-bold tracking-tight">SmartSupport <span className="text-indigo-400">AI</span></span>
        </div>
        <nav className="flex items-center gap-2 text-sm">
          <button onClick={() => onNavigate('landing')} className="px-3 py-1.5 text-slate-400 hover:text-white transition-colors">Home</button>
          <button className="px-3 py-1.5 text-white bg-indigo-600/20 rounded-lg border border-indigo-500/30">Dashboard</button>
          <button onClick={() => onNavigate('analytics')} className="px-3 py-1.5 text-slate-400 hover:text-white transition-colors">Analytics</button>
        </nav>
      </div>

      <div className="max-w-7xl mx-auto p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black text-white">Support Analysis Dashboard</h1>
            <p className="text-slate-500 text-sm mt-0.5">Submit a ticket to run multi-model analysis</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => window.open(getReportUrl(), '_blank')}
              className="hidden md:flex items-center gap-2 px-4 py-2 rounded-lg glass border border-white/10 text-sm text-slate-300 hover:text-white hover:border-indigo-500/30 transition-all"
            >
              <BarChart2 className="w-4 h-4" />
              PDF Report
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Input panel */}
          <div className="lg:col-span-2 space-y-4">
            {/* Query input */}
            <div className="glass-card p-5">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">
                Customer Support Query
              </label>
              <textarea
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Enter a customer support message... e.g. 'My order has not arrived and I want a refund.'"
                className="w-full bg-transparent text-white placeholder-slate-600 text-sm resize-none outline-none min-h-[110px] leading-relaxed"
              />
              <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-white/5">
                <span className="text-xs text-slate-600 mr-1 self-center">Quick examples:</span>
                {DEMO_QUERIES.slice(0, 3).map(q => (
                  <button
                    key={q}
                    onClick={() => setQuery(q)}
                    className="text-xs px-2.5 py-1 rounded-lg bg-white/5 hover:bg-indigo-500/10 text-slate-400 hover:text-indigo-300 border border-white/5 hover:border-indigo-500/20 transition-all"
                  >
                    {q.slice(0, 35)}…
                  </button>
                ))}
              </div>
            </div>

            {/* Model selection */}
            <div className="glass-card p-5">
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">
                Primary Response Model
              </label>
              <div className="grid grid-cols-3 gap-3">
                {MODEL_OPTIONS.map(opt => (
                  <button
                    key={opt.value}
                    onClick={() => setPrimaryModel(opt.value)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      primaryModel === opt.value
                        ? 'border-indigo-500/60 bg-indigo-500/10 text-white'
                        : 'border-white/8 glass text-slate-400 hover:border-white/15'
                    }`}
                  >
                    <div className="font-semibold text-sm">{opt.label}</div>
                    <div className="text-xs opacity-60 mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
              <p className="text-xs text-slate-600 mt-3">
                All three models run in parallel — this selection only determines which response is shown first.
              </p>
            </div>

            {/* Analyze button */}
            <button
              onClick={handleAnalyze}
              disabled={!query.trim() || loading}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-40 disabled:cursor-not-allowed font-bold text-white transition-all glow-indigo flex items-center justify-center gap-3"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Analyzing with 3 AI models…
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Analyze Ticket
                </>
              )}
            </button>

            {error && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="flex items-start gap-3 px-4 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-sm">
                <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                {error}
              </motion.div>
            )}
          </div>

          {/* API Keys panel */}
          <div>
            <div className="glass-card p-5">
              <button
                onClick={() => setShowKeys(s => !s)}
                className="flex items-center justify-between w-full"
              >
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-indigo-400" />
                  <span className="font-semibold text-sm">API Keys</span>
                  {(apiKeys.openaiKey || apiKeys.geminiKey || apiKeys.groqKey) && (
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  )}
                </div>
                <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${showKeys ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {showKeys && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="space-y-3 mt-4 pt-4 border-t border-white/5">
                      {([
                        { key: 'openaiKey' as const, label: 'OpenAI API Key', placeholder: 'sk-...' },
                        { key: 'geminiKey' as const, label: 'Gemini API Key', placeholder: 'AIza...' },
                        { key: 'groqKey' as const, label: 'Groq API Key', placeholder: 'gsk_...' },
                      ] as const).map(({ key, label, placeholder }) => (
                        <div key={key}>
                          <label className="block text-xs text-slate-500 mb-1.5">{label}</label>
                          <div className="flex gap-2">
                            <input
                              type={showKeyValues[key.replace('Key', '') as keyof typeof showKeyValues] ? 'text' : 'password'}
                              value={apiKeys[key]}
                              onChange={e => setApiKeys(k => ({ ...k, [key]: e.target.value }))}
                              placeholder={placeholder}
                              className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-600 outline-none focus:border-indigo-500/50 min-w-0"
                            />
                            <button
                              onClick={() => setShowKeyValues(s => ({ ...s, [key.replace('Key', '')]: !s[key.replace('Key', '') as keyof typeof s] }))}
                              className="px-2 rounded-lg bg-white/5 border border-white/10 text-slate-500 hover:text-white transition-colors"
                            >
                              {showKeyValues[key.replace('Key', '') as keyof typeof showKeyValues] ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                            </button>
                          </div>
                        </div>
                      ))}
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Keys are sent directly to the backend and never stored. Or use Demo Mode.
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Status card */}
            {primaryResult && (
              <motion.div
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`mt-4 glass-card p-5 border ${
                  primaryResult.escalation === 'Escalate to Human Agent'
                    ? 'border-red-500/30'
                    : 'border-emerald-500/30'
                }`}
              >
                <div className="flex items-center gap-3 mb-3">
                  {primaryResult.escalation === 'Escalate to Human Agent' ? (
                    <div className="w-9 h-9 rounded-xl bg-red-500/10 flex items-center justify-center">
                      <User className="w-4 h-4 text-red-400" />
                    </div>
                  ) : (
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                      <CheckCircle className="w-4 h-4 text-emerald-400" />
                    </div>
                  )}
                  <div>
                    <div className="text-xs text-slate-500 font-medium">Resolution Status</div>
                    <div className={`font-bold text-sm ${primaryResult.escalation === 'Escalate to Human Agent' ? 'text-red-400' : 'text-emerald-400'}`}>
                      {primaryResult.escalation}
                    </div>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Category</span>
                    <span className="text-white font-medium">{primaryResult.category}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Priority</span>
                    <span className={`font-bold ${primaryResult.priority === 'High' ? 'text-red-400' : primaryResult.priority === 'Medium' ? 'text-amber-400' : 'text-emerald-400'}`}>
                      {primaryResult.priority}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Sentiment</span>
                    <span className={`font-medium ${primaryResult.sentiment === 'Negative' ? 'text-red-400' : primaryResult.sentiment === 'Positive' ? 'text-emerald-400' : 'text-slate-300'}`}>
                      {primaryResult.sentiment}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Confidence</span>
                    <span className="text-white font-medium">{Math.round(primaryResult.confidence * 100)}%</span>
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>

        {/* Results */}
        <AnimatePresence>
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              {/* Primary response */}
              <div className="glass-card p-6 border border-indigo-500/20">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-indigo-400" />
                    <h3 className="font-bold text-white">Generated Support Response</h3>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/20">
                      via {MODEL_OPTIONS.find(m => m.value === result.primary_model)?.label}
                    </span>
                  </div>
                  <button
                    onClick={() => copyText(result.primary_result.response, 'response')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass text-xs text-slate-400 hover:text-white border border-white/5 hover:border-white/10 transition-all"
                  >
                    {copied === 'response' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    {copied === 'response' ? 'Copied!' : 'Copy'}
                  </button>
                </div>
                <p className="text-slate-200 leading-relaxed">{result.primary_result.response}</p>
                <div className="flex gap-5 mt-4 pt-4 border-t border-white/5 text-xs text-slate-500">
                  <span className="flex items-center gap-1.5"><Clock className="w-3 h-3" />{result.primary_result.response_time}s</span>
                  <span className="flex items-center gap-1.5"><Zap className="w-3 h-3" />{result.primary_result.token_usage} tokens</span>
                  <span className="flex items-center gap-1.5"><DollarSign className="w-3 h-3" />${result.primary_result.estimated_cost.toFixed(5)}</span>
                </div>
              </div>

              {/* All model results */}
              <div>
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <Brain className="w-5 h-5 text-indigo-400" />
                  All Model Results
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {(['openai', 'gemini', 'llama3'] as ModelName[]).map(model => (
                    <ResultCard
                      key={model}
                      model={model}
                      result={result.all_results[model]}
                      isPrimary={model === result.primary_model}
                    />
                  ))}
                </div>
              </div>

              {/* Comparison table */}
              <ComparisonTable results={result.all_results} />

              {/* Recommendation */}
              <RecommendationCard recommendation={result.recommendation} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
