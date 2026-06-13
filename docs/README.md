# SmartSupport AI

> **Multi-LLM Customer Support Automation & Evaluation Platform**

SmartSupport AI is a production-ready platform that processes every customer support ticket through OpenAI GPT-3.5, Google Gemini 1.5 Flash, and Meta Llama 3 simultaneously — comparing model outputs on quality, speed, and cost, then recommending the optimal response.

---

## Screenshots

| Landing Page | Dashboard | Analytics |
|---|---|---|
| ![Landing](screenshots/landing.png) | ![Dashboard](screenshots/dashboard.png) | ![Analytics](screenshots/analytics.png) |

---

## Features

- **Multi-LLM Parallel Execution** — All three models run concurrently via ThreadPoolExecutor
- **Automatic Classification** — 6 ticket categories detected automatically
- **Sentiment Analysis** — Positive / Neutral / Negative detection
- **Priority Detection** — Low / Medium / High with rule-based escalation logic
- **Response Generation** — Professional customer support responses per model
- **Confidence Scoring** — Per-model confidence (0.0–1.0)
- **AI Recommendation Engine** — Scores models on quality, speed, and cost
- **Side-by-Side Comparison Table** — All metrics in one view
- **Analytics Dashboard** — Recharts-powered visualizations
- **PDF Research Report** — Downloadable comparison report (ReportLab)
- **SQLite Persistence** — All tickets and results stored locally
- **LangChain Orchestration** — Prompt management and output parsing

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Tailwind CSS, Shadcn/UI, Framer Motion |
| Backend | Python 3.12, Flask 3, Flask-CORS |
| AI Orchestration | LangChain |
| AI Models | OpenAI GPT-3.5, Google Gemini 1.5 Flash, Llama 3 via Groq |
| Database | SQLite |
| Charts | Recharts |
| PDF | ReportLab |

---

## Project Structure

```
SmartSupport-AI/
├── backend/
│   ├── app.py                    # Flask application factory
│   ├── database.py               # SQLite schema + helpers
│   ├── requirements.txt
│   ├── .env.example
│   ├── routes/
│   │   ├── analyze.py            # POST /api/analyze
│   │   ├── analytics.py          # GET  /api/analytics
│   │   └── report.py             # GET  /api/report/download
│   └── services/
│       ├── llm_service.py        # LangChain multi-model callers
│       └── recommendation.py     # Scoring + recommendation engine
├── smartsupport-frontend/        # React app (Vite + TypeScript)
│   └── src/
│       ├── pages/
│       │   ├── LandingPage.tsx
│       │   ├── DashboardPage.tsx
│       │   └── AnalyticsPage.tsx
│       ├── components/
│       │   ├── ComparisonTable.tsx
│       │   ├── RecommendationCard.tsx
│       │   └── ResultCard.tsx
│       ├── lib/api.ts             # Backend API client
│       ├── data/mock.ts           # Demo mode data
│       └── types/index.ts        # TypeScript types
└── docs/
    ├── README.md                 # This file
    ├── INSTALLATION.md
    ├── API_DOCS.md
    ├── ARCHITECTURE.md
    └── DEPLOYMENT.md
```

---

## Quick Start

### 1. Clone & Setup Backend

```bash
git clone <repo>
cd SmartSupport-AI/backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your API keys
python app.py
```

### 2. Setup Frontend

```bash
cd ../smartsupport-frontend
pnpm install
pnpm dev
```

### 3. Open in browser

```
http://localhost:5173
```

---

## API Keys Required

| Model | Key | Where to get |
|---|---|---|
| OpenAI GPT-3.5 | `OPENAI_API_KEY` | https://platform.openai.com/api-keys |
| Google Gemini | `GOOGLE_API_KEY` | https://aistudio.google.com/app/apikey |
| Llama 3 (Groq) | `GROQ_API_KEY` | https://console.groq.com/keys |

> Keys can be set in `backend/.env` or entered in the Dashboard UI at runtime.

---

## Demo Mode

The frontend includes a **Demo Mode** toggle that simulates AI responses without requiring API keys. Enable it on the Dashboard to explore all features instantly.

---

## Ticket Categories

| Category | Example |
|---|---|
| Refund Request | "I want a refund for order #1234" |
| Delivery Issue | "My order hasn't arrived in 2 weeks" |
| Product Defect | "The item I received is broken" |
| Payment Issue | "I was charged twice this month" |
| Account Issue | "I can't log into my account" |
| General Inquiry | "How do I upgrade my plan?" |

---

## Escalation Logic

```
IF priority == "High"  →  "Escalate to Human Agent"
ELSE                   →  "Auto Resolved"

Priority = "High" WHEN:
  sentiment == "Negative" AND category IN ["Refund Request", "Payment Issue"]
```

---

## Author

Built for AI Innovation Engineer technical evaluation.
