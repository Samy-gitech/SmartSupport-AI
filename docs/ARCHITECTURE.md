# Architecture — SmartSupport AI

## System Overview

SmartSupport AI is a three-tier architecture: a React SPA frontend, a Flask REST API backend,
and a SQLite database layer. All AI model calls are orchestrated by LangChain and executed
concurrently using Python's `ThreadPoolExecutor`.

---

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          CLIENT (Browser)                               │
│                                                                         │
│   ┌──────────────┐   ┌──────────────────┐   ┌───────────────────────┐  │
│   │  Landing Page│   │  Dashboard Page  │   │   Analytics Page      │  │
│   │  (SaaS UI)   │   │  (Ticket Input + │   │  (Recharts Dashboard) │  │
│   └──────────────┘   │   Results View)  │   └───────────────────────┘  │
│                       └──────────────────┘                              │
│                               │                                         │
│          React 18 + TypeScript + Tailwind CSS + Framer Motion           │
└───────────────────────────────┼─────────────────────────────────────────┘
                                │ HTTP / REST (JSON)
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                         FLASK BACKEND  :5000                            │
│                                                                         │
│   ┌──────────────────────────────────────────────────────────────────┐  │
│   │  Routes Layer                                                    │  │
│   │  POST /api/analyze  │  GET /api/analytics  │  GET /api/report   │  │
│   └───────────────────────────────┬──────────────────────────────────┘  │
│                                   │                                     │
│   ┌───────────────────────────────▼──────────────────────────────────┐  │
│   │  Services Layer                                                  │  │
│   │                                                                  │  │
│   │  ┌─────────────────────────────────────────────────────────┐    │  │
│   │  │  LangChain Orchestrator (llm_service.py)                │    │  │
│   │  │                                                         │    │  │
│   │  │  ThreadPoolExecutor (max_workers=3)                     │    │  │
│   │  │  ┌──────────────┐ ┌──────────────┐ ┌─────────────────┐ │    │  │
│   │  │  │ call_openai()│ │call_gemini() │ │ call_llama3()   │ │    │  │
│   │  │  │              │ │              │ │                 │ │    │  │
│   │  │  │ ChatOpenAI   │ │ ChatGoogle   │ │    ChatGroq     │ │    │  │
│   │  │  │ gpt-3.5-turbo│ │gemini-1.5-  │ │llama3-8b-8192   │ │    │  │
│   │  │  │              │ │   flash      │ │                 │ │    │  │
│   │  │  └──────┬───────┘ └──────┬───────┘ └───────┬─────────┘ │    │  │
│   │  │         │                │                  │           │    │  │
│   │  │         └────────────────┼──────────────────┘           │    │  │
│   │  │                          │                               │    │  │
│   │  │              Pydantic Output Parser                      │    │  │
│   │  │         {category, priority, sentiment,                  │    │  │
│   │  │          response, confidence}                           │    │  │
│   │  └──────────────────────────┬──────────────────────────────┘    │  │
│   │                             │                                    │  │
│   │  ┌──────────────────────────▼──────────────────────────────┐    │  │
│   │  │  recommendation.py                                      │    │  │
│   │  │  Weighted scoring: confidence(35%) + speed(25%)         │    │  │
│   │  │                  + cost(25%) + quality(15%)             │    │  │
│   │  └──────────────────────────┬──────────────────────────────┘    │  │
│   └───────────────────────────────────────────────────────────────────┘  │
│                                   │                                     │
│   ┌───────────────────────────────▼──────────────────────────────────┐  │
│   │  Database Layer (database.py)                                    │  │
│   │  SQLite — smartsupport.db                                        │  │
│   │  Tables: tickets | model_results | recommendations               │  │
│   └──────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
                          │              │              │
                          ▼              ▼              ▼
                   OpenAI API      Google AI API    Groq API
                  (gpt-3.5-turbo) (gemini-1.5-flash) (llama3-8b)
```

---

## Data Flow

### Ticket Analysis Request

```
1. User submits query via DashboardPage
2. Frontend → POST /api/analyze  { query, primaryModel, apiKeys }
3. Flask receives request → validates input → saves ticket to SQLite
4. LangChain builds SystemMessage + HumanMessage prompt
5. ThreadPoolExecutor spawns 3 concurrent workers:
   - Worker A: LangChain → ChatOpenAI  → OpenAI API  → parse → result
   - Worker B: LangChain → ChatGemini  → Google API  → parse → result
   - Worker C: LangChain → ChatGroq    → Groq API    → parse → result
6. All results saved to model_results table
7. Recommendation engine scores all three models
8. Recommendation saved to recommendations table
9. Full response JSON returned to frontend
10. Frontend renders: primary result, comparison table, recommendation
```

### Analytics Request

```
1. AnalyticsPage mounts → GET /api/analytics
2. Flask queries SQLite for aggregated metrics
3. Returns: totals, distributions, model performance, recent tickets
4. Recharts renders: bar charts, pie chart, radar chart, table
```

---

## LangChain Integration

```
LangChain Role         Component Used
─────────────────────────────────────────────────
Prompt Management      SystemMessage + HumanMessage templates
Model Routing          ChatOpenAI, ChatGoogleGenerativeAI, ChatGroq
Output Parsing         Custom _parse_response() with Pydantic validation
Fallback Handling      _error_result() returns valid stub on failure
```

**Prompt Template (shared across models):**

```
SYSTEM: You are SmartSupport AI. Analyze the ticket and return JSON:
        { category, priority, sentiment, response, confidence }

HUMAN: Customer ticket: "{query}"
       Analyze and respond in JSON:
```

---

## Concurrency Model

```python
with ThreadPoolExecutor(max_workers=3) as executor:
    futures = {executor.submit(run_model, m): m for m in MODEL_CALLERS}
    for future in as_completed(futures):
        model_name, result = future.result()
        results[model_name] = result
```

All three models execute in parallel. The primary model's result is surfaced first in the UI,
but all three complete before the response is returned.

---

## Recommendation Algorithm

```
For each model m:
  speed_score  = (max_time - time_m) / (max_time - min_time)   # lower = better
  cost_score   = (max_cost - cost_m) / (max_cost - min_cost)   # lower = better
  conf_score   = confidence_m                                   # higher = better
  qual_score   = min(1.0, response_length / 300)               # proxy for detail

  total_score  = 0.35 × conf_score
               + 0.25 × speed_score
               + 0.25 × cost_score
               + 0.15 × qual_score

recommended_model = argmax(total_score)
```

---

## Security Considerations

| Concern | Mitigation |
|---|---|
| API key exposure | Keys sent to backend only, never logged or stored in DB |
| SQL injection | Parameterized queries (`?` placeholders) throughout |
| CORS | Restricted to `localhost:5173` in production config |
| Secret key | `SECRET_KEY` env var required for production |
| Input length | 16MB max request size enforced by Flask config |

---

## Scalability Path

For production scale:

1. **Replace SQLite** → PostgreSQL or MySQL
2. **Replace ThreadPoolExecutor** → Celery + Redis for async job queue
3. **Add rate limiting** → Flask-Limiter
4. **Add caching** → Redis cache for repeated queries
5. **Container** → Docker + docker-compose
6. **Deploy** → AWS ECS / GCP Cloud Run / Railway
