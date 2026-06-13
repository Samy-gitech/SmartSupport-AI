# SmartSupport AI

**Multi-LLM Customer Support Automation & Evaluation Platform**

> Built for the AI Innovation Engineer technical assignment. Production-ready, modular, and scalable.

---

## What It Does

SmartSupport AI submits every customer support ticket to three AI models **simultaneously**:

- **OpenAI GPT-3.5** — industry-leading quality
- **Google Gemini 1.5 Flash** — fastest + most cost-effective
- **Meta Llama 3 via Groq** — ultra-low latency, open-source

Each model performs:

| Task | Output |
|---|---|
| Ticket Classification | Refund / Delivery / Defect / Payment / Account / General |
| Sentiment Analysis | Positive / Neutral / Negative |
| Priority Detection | Low / Medium / High |
| Response Generation | Professional 2–4 sentence support reply |
| Confidence Scoring | 0.0 – 1.0 |

The system then scores all three models and **automatically recommends the best one** based on quality, speed, and cost.

---

## Tech Stack

```
Frontend:  React 18 · TypeScript · Tailwind CSS · Shadcn/UI · Framer Motion · Recharts
Backend:   Python 3.12 · Flask 3 · LangChain · Pydantic
AI Models: OpenAI GPT-3.5 · Google Gemini 1.5 Flash · Llama 3 (Groq)
Database:  SQLite
PDF:       ReportLab
```

---

## Quick Start

```bash
# Backend
cd backend
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env    # add your API keys
python app.py

# Frontend (new terminal)
cd smartsupport-frontend
pnpm install && pnpm dev
# → http://localhost:5173
```

No API keys? Enable **Demo Mode** in the Dashboard to explore with simulated data.

---

## Project Structure

```
SmartSupport-AI/
├── backend/            Flask API + LangChain + SQLite
├── smartsupport-frontend/  React SPA
├── docs/               README, API docs, Architecture, Deployment
└── screenshots/        UI screenshots
```

---

## Documentation

| Document | Description |
|---|---|
| [docs/README.md](docs/README.md) | Feature list, structure, quick start |
| [docs/INSTALLATION.md](docs/INSTALLATION.md) | Step-by-step setup guide |
| [docs/API_DOCS.md](docs/API_DOCS.md) | REST API reference |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System design + data flow diagram |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Docker, Railway, AWS deployment |

---

## License

MIT — free to use for evaluation purposes.
