# API Documentation — SmartSupport AI

Base URL: `http://localhost:5000`

All endpoints return JSON. All POST endpoints accept `Content-Type: application/json`.

---

## Health Check

### `GET /api/health`

Returns service status.

**Response**
```json
{
  "status": "ok",
  "service": "SmartSupport AI",
  "version": "1.0.0"
}
```

---

## Analyze Ticket

### `POST /api/analyze`

Submits a customer support ticket for multi-LLM analysis. All three models execute concurrently.

**Request Body**

```json
{
  "query": "My order has not arrived and I want a refund.",
  "primaryModel": "gemini",
  "openaiKey": "sk-...",
  "geminiKey": "AIza...",
  "groqKey": "gsk_..."
}
```

| Field | Type | Required | Description |
|---|---|---|---|
| `query` | string | ✅ | Customer support message (1–4000 chars) |
| `primaryModel` | string | ✅ | `"openai"` \| `"gemini"` \| `"llama3"` |
| `openaiKey` | string | ⬜ | OpenAI API key (falls back to env var) |
| `geminiKey` | string | ⬜ | Google API key (falls back to env var) |
| `groqKey` | string | ⬜ | Groq API key (falls back to env var) |

**Response** `200 OK`

```json
{
  "ticket_id": 42,
  "query": "My order has not arrived and I want a refund.",
  "primary_model": "gemini",
  "primary_result": {
    "model": "gemini",
    "category": "Refund Request",
    "priority": "High",
    "sentiment": "Negative",
    "response": "We sincerely apologize for the inconvenience...",
    "confidence": 0.91,
    "response_time": 0.87,
    "token_usage": 312,
    "estimated_cost": 0.000234,
    "status": "success",
    "escalation": "Escalate to Human Agent"
  },
  "all_results": {
    "openai": { ... },
    "gemini": { ... },
    "llama3": { ... }
  },
  "recommendation": {
    "recommended_model": "gemini",
    "display_name": "Google Gemini",
    "reasoning": "**Google Gemini** is recommended due to...",
    "scores": {
      "openai": 74.2,
      "gemini": 87.3,
      "llama3": 82.1
    },
    "raw_scores": {
      "gemini": {
        "confidence": 88.0,
        "speed": 78.0,
        "cost": 92.0,
        "quality": 86.0,
        "total": 87.3
      }
    }
  }
}
```

**Model Result Object**

| Field | Type | Values |
|---|---|---|
| `category` | string | `Refund Request`, `Delivery Issue`, `Product Defect`, `Payment Issue`, `Account Issue`, `General Inquiry` |
| `priority` | string | `Low`, `Medium`, `High` |
| `sentiment` | string | `Positive`, `Neutral`, `Negative` |
| `response` | string | Generated support response (2–4 sentences) |
| `confidence` | float | `0.0` – `1.0` |
| `response_time` | float | Seconds (e.g. `0.87`) |
| `token_usage` | integer | Total input + output tokens |
| `estimated_cost` | float | USD (e.g. `0.000234`) |
| `status` | string | `success`, `error`, `no_key` |
| `escalation` | string | `Auto Resolved`, `Escalate to Human Agent` |

**Error Responses**

| Code | Reason |
|---|---|
| `400` | Missing or empty `query` field |
| `400` | Invalid `primaryModel` value |
| `500` | Internal server error |

```json
{ "error": "query is required" }
```

---

## Analytics

### `GET /api/analytics`

Returns aggregated metrics from all processed tickets.

**Response** `200 OK`

```json
{
  "total_tickets": 247,
  "category_distribution": [
    { "category": "Delivery Issue", "count": 72 },
    { "category": "Refund Request", "count": 58 }
  ],
  "sentiment_distribution": [
    { "sentiment": "Negative", "count": 138 },
    { "sentiment": "Neutral", "count": 74 },
    { "sentiment": "Positive", "count": 35 }
  ],
  "model_performance": [
    {
      "model_name": "gemini",
      "avg_response_time": 0.87,
      "avg_confidence": 0.88,
      "avg_cost": 0.000234,
      "total_runs": 247
    }
  ],
  "recent_tickets": [
    {
      "id": 42,
      "query": "My order has not arrived...",
      "primary_model": "gemini",
      "created_at": "2024-11-01T14:32:10",
      "category": "Refund Request",
      "priority": "High",
      "sentiment": "Negative"
    }
  ]
}
```

---

## Research Report

### `GET /api/report/download`

Generates and downloads a PDF research report comparing all three LLMs.

**Response** `200 OK`

- Content-Type: `application/pdf`
- Content-Disposition: `attachment; filename="SmartSupport_AI_Research_Report_YYYYMMDD.pdf"`

**Error** `500`
```json
{
  "error": "reportlab is required",
  "hint": "Run: pip install reportlab"
}
```

---

## Priority & Escalation Rules

The priority is determined using these rules applied in order:

```
1. Negative sentiment + (Refund Request OR Payment Issue) → High
2. Negative sentiment + other category                   → Medium
3. Neutral sentiment + simple inquiry                    → Low
4. Neutral sentiment + complex issue                     → Medium
5. Positive sentiment                                    → Low

Escalation:
  priority == "High" → "Escalate to Human Agent"
  priority != "High" → "Auto Resolved"
```

---

## Cost Estimation

Token costs used for estimation (per 1,000 tokens):

| Model | Input | Output |
|---|---|---|
| OpenAI GPT-3.5 | $0.0015 | $0.0020 |
| Gemini 1.5 Flash | $0.00035 | $0.00105 |
| Llama 3 (Groq) | $0.0001 | $0.0001 |

Token count is estimated as: `words × 4/3`.

---

## Recommendation Scoring

The recommendation engine scores each model using a weighted formula:

```
score = (confidence × 0.35) + (speed × 0.25) + (cost × 0.25) + (quality × 0.15)
```

Where each component is normalized 0–100:
- **confidence** — raw confidence value × 100
- **speed** — inversely proportional to response time
- **cost** — inversely proportional to estimated cost
- **quality** — proportional to response length (proxy for detail)

---

## Database Schema

### `tickets`
| Column | Type | Description |
|---|---|---|
| `id` | INTEGER PK | Auto-increment |
| `query` | TEXT | Customer message |
| `primary_model` | TEXT | Selected primary model |
| `created_at` | TIMESTAMP | Auto-set on insert |

### `model_results`
| Column | Type | Description |
|---|---|---|
| `id` | INTEGER PK | |
| `ticket_id` | INTEGER FK | References tickets.id |
| `model_name` | TEXT | `openai`, `gemini`, `llama3` |
| `category` | TEXT | |
| `priority` | TEXT | |
| `sentiment` | TEXT | |
| `confidence` | REAL | |
| `response` | TEXT | |
| `response_time` | REAL | Seconds |
| `token_usage` | INTEGER | |
| `estimated_cost` | REAL | USD |
| `status` | TEXT | `success`, `error`, `no_key` |
| `error_message` | TEXT | Only on error |

### `recommendations`
| Column | Type | Description |
|---|---|---|
| `id` | INTEGER PK | |
| `ticket_id` | INTEGER FK | |
| `recommended_model` | TEXT | |
| `reasoning` | TEXT | |
| `scores` | TEXT | JSON string |
