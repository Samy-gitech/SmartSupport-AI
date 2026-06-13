import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend, RadarChart,
  Radar, PolarGrid, PolarAngleAxis
} from 'recharts'
import { Sparkles, TrendingUp, Clock, DollarSign, Ticket, RefreshCw } from 'lucide-react'
import type { AnalyticsData } from '../types'
import { fetchAnalytics } from '../lib/api'
import { generateMockAnalytics } from '../data/mock'

interface AnalyticsProps {
  onNavigate: (page: string) => void
}

const COLORS = ['#6366f1', '#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444']

const SENTIMENT_COLORS = {
  Negative: '#ef4444',
  Neutral: '#64748b',
  Positive: '#10b981',
}

const MODEL_COLORS: Record<string, string> = {
  openai: '#6366f1',
  gemini: '#3b82f6',
  llama3: '#f59e0b',
}

const MODEL_LABELS: Record<string, string> = {
  openai: 'OpenAI',
  gemini: 'Gemini',
  llama3: 'Llama 3',
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div className="glass-card px-3 py-2 text-xs">
      <div className="text-slate-400 mb-1">{label}</div>
      {payload.map((entry: any) => (
        <div key={entry.name} style={{ color: entry.color }} className="font-medium">
          {entry.name}: {typeof entry.value === 'number' && entry.value < 1 ? entry.value.toFixed(3) : entry.value}
        </div>
      ))}
    </div>
  )
}

export default function AnalyticsPage({ onNavigate }: AnalyticsProps) {
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [useMock, setUseMock] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const res = await fetchAnalytics()
      if (!res.total_tickets || res.total_tickets === 0) {
        setData(generateMockAnalytics())
        setUseMock(true)
      } else {
        setData(res)
        setUseMock(false)
      }
    } catch {
      setData(generateMockAnalytics())
      setUseMock(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const modelPerfData = data?.model_performance.map(m => ({
    name: MODEL_LABELS[m.model_name] || m.model_name,
    'Avg Time (s)': parseFloat(m.avg_response_time.toFixed(3)),
    'Confidence': parseFloat((m.avg_confidence * 100).toFixed(1)),
    'Avg Cost ($)': parseFloat((m.avg_cost * 1000).toFixed(4)),
  })) || []

  if (loading) {
    return (
      <div className="min-h-screen bg-[#060B18] flex items-center justify-center">
        <div className="text-center">
          <div className="spinner mx-auto mb-4" />
          <p className="text-slate-500 text-sm">Loading analytics…</p>
        </div>
      </div>
    )
  }

  if (!data) return null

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
          <button onClick={() => onNavigate('dashboard')} className="px-3 py-1.5 text-slate-400 hover:text-white transition-colors">Dashboard</button>
          <button className="px-3 py-1.5 text-white bg-indigo-600/20 rounded-lg border border-indigo-500/30">Analytics</button>
        </nav>
      </div>

      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-black">Analytics Dashboard</h1>
            <p className="text-slate-500 text-sm mt-0.5">
              {useMock ? 'Demo data — connect backend for live metrics' : 'Live data from your SmartSupport instance'}
            </p>
          </div>
          <button onClick={load} className="flex items-center gap-2 px-4 py-2 rounded-lg glass border border-white/10 text-sm text-slate-300 hover:text-white transition-all">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>

        {useMock && (
          <div className="flex items-center gap-2 px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-sm">
            Showing demo data. Start the Flask backend to see live metrics.
          </div>
        )}

        {/* KPI cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            {
              label: 'Total Tickets',
              value: data.total_tickets.toLocaleString(),
              icon: Ticket,
              color: 'text-indigo-400',
              bg: 'bg-indigo-500/10',
            },
            {
              label: 'Avg Response Time',
              value: `${(data.model_performance.reduce((a, m) => a + m.avg_response_time, 0) / (data.model_performance.length || 1)).toFixed(2)}s`,
              icon: Clock,
              color: 'text-emerald-400',
              bg: 'bg-emerald-500/10',
            },
            {
              label: 'Avg Confidence',
              value: `${Math.round(data.model_performance.reduce((a, m) => a + m.avg_confidence, 0) / (data.model_performance.length || 1) * 100)}%`,
              icon: TrendingUp,
              color: 'text-blue-400',
              bg: 'bg-blue-500/10',
            },
            {
              label: 'Avg Cost/Ticket',
              value: `$${(data.model_performance.reduce((a, m) => a + m.avg_cost, 0) / (data.model_performance.length || 1)).toFixed(5)}`,
              icon: DollarSign,
              color: 'text-amber-400',
              bg: 'bg-amber-500/10',
            },
          ].map(({ label, value, icon: Icon, color, bg }) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card p-5"
            >
              <div className={`w-9 h-9 rounded-xl ${bg} flex items-center justify-center mb-3`}>
                <Icon className={`w-4 h-4 ${color}`} />
              </div>
              <div className="text-2xl font-black text-white">{value}</div>
              <div className="text-xs text-slate-500 mt-0.5">{label}</div>
            </motion.div>
          ))}
        </div>

        {/* Charts row 1 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Category distribution */}
          <div className="glass-card p-5">
            <h3 className="font-bold text-sm mb-4 text-slate-300">Ticket Category Distribution</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.category_distribution} barSize={24}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                <XAxis dataKey="category" tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} axisLine={false}
                  tickFormatter={v => v.split(' ')[0]} />
                <YAxis tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {data.category_distribution.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Sentiment pie */}
          <div className="glass-card p-5">
            <h3 className="font-bold text-sm mb-4 text-slate-300">Sentiment Distribution</h3>
            <div className="flex items-center gap-6">
              <ResponsiveContainer width="50%" height={180}>
                <PieChart>
                  <Pie
                    data={data.sentiment_distribution}
                    dataKey="count"
                    nameKey="sentiment"
                    cx="50%" cy="50%"
                    innerRadius={50} outerRadius={75}
                    paddingAngle={3}
                  >
                    {data.sentiment_distribution.map((entry, i) => (
                      <Cell key={i} fill={SENTIMENT_COLORS[entry.sentiment as keyof typeof SENTIMENT_COLORS] || '#64748b'} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-3">
                {data.sentiment_distribution.map(item => {
                  const total = data.sentiment_distribution.reduce((a, b) => a + b.count, 0)
                  const pct = Math.round((item.count / total) * 100)
                  return (
                    <div key={item.sentiment} className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: SENTIMENT_COLORS[item.sentiment as keyof typeof SENTIMENT_COLORS] || '#64748b' }} />
                      <span className="text-xs text-slate-400">{item.sentiment}</span>
                      <span className="text-xs font-bold text-white ml-auto">{pct}%</span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Charts row 2 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Model performance bar */}
          <div className="glass-card p-5">
            <h3 className="font-bold text-sm mb-4 text-slate-300">Model Performance Comparison</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={modelPerfData} barSize={20}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis yAxisId="left" tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} axisLine={false} />
                <YAxis yAxisId="right" orientation="right" tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} axisLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#64748b' }} />
                <Bar yAxisId="left" dataKey="Confidence" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar yAxisId="right" dataKey="Avg Time (s)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Radar chart */}
          <div className="glass-card p-5">
            <h3 className="font-bold text-sm mb-4 text-slate-300">Multi-Dimensional Model Analysis</h3>
            <ResponsiveContainer width="100%" height={220}>
              <RadarChart data={[
                { metric: 'Speed',   openai: 45, gemini: 78, llama3: 97 },
                { metric: 'Quality', openai: 91, gemini: 88, llama3: 83 },
                { metric: 'Cost',    openai: 38, gemini: 92, llama3: 98 },
                { metric: 'Context', openai: 60, gemini: 99, llama3: 40 },
                { metric: 'OSS',     openai: 0,  gemini: 0,  llama3: 100 },
              ]}>
                <PolarGrid stroke="rgba(255,255,255,0.08)" />
                <PolarAngleAxis dataKey="metric" tick={{ fill: '#64748b', fontSize: 10 }} />
                <Radar name="OpenAI" dataKey="openai" stroke="#6366f1" fill="#6366f1" fillOpacity={0.15} />
                <Radar name="Gemini" dataKey="gemini" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.15} />
                <Radar name="Llama 3" dataKey="llama3" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.15} />
                <Legend wrapperStyle={{ fontSize: '11px', color: '#64748b' }} />
                <Tooltip content={<CustomTooltip />} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent tickets table */}
        <div className="glass-card overflow-hidden">
          <div className="px-6 py-4 border-b border-white/5">
            <h3 className="font-bold text-white">Recent Tickets</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/5">
                  {['#', 'Query', 'Model', 'Category', 'Priority', 'Sentiment', 'Time'].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs text-slate-500 font-semibold uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {data.recent_tickets.map(ticket => (
                  <tr key={ticket.id} className="hover:bg-white/2 transition-colors">
                    <td className="px-4 py-3 text-xs text-slate-600">#{ticket.id}</td>
                    <td className="px-4 py-3 text-xs text-slate-300 max-w-[200px] truncate">{ticket.query}</td>
                    <td className="px-4 py-3">
                      <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: (MODEL_COLORS[ticket.primary_model] || '#6366f1') + '20', color: MODEL_COLORS[ticket.primary_model] || '#6366f1' }}>
                        {MODEL_LABELS[ticket.primary_model] || ticket.primary_model}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-400">{ticket.category}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium ${ticket.priority === 'High' ? 'text-red-400' : ticket.priority === 'Medium' ? 'text-amber-400' : 'text-emerald-400'}`}>
                        {ticket.priority}
                      </span>
                    </td>
                    <td className={`px-4 py-3 text-xs font-medium ${ticket.sentiment === 'Negative' ? 'text-red-400' : ticket.sentiment === 'Positive' ? 'text-emerald-400' : 'text-slate-400'}`}>
                      {ticket.sentiment}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {new Date(ticket.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
