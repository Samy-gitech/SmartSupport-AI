# Installation Guide — SmartSupport AI

## System Requirements

| Requirement | Minimum |
|---|---|
| Python | 3.10+ |
| Node.js | 18+ |
| pnpm | 8+ (or npm/yarn) |
| OS | Windows, macOS, Linux |
| RAM | 512 MB |
| Disk | 500 MB |

---

## Step 1: Clone the Repository

```bash
git clone https://github.com/your-org/SmartSupport-AI.git
cd SmartSupport-AI
```

---

## Step 2: Backend Setup

### 2a. Create Python virtual environment

```bash
cd backend
python3 -m venv venv

# Activate (Linux/macOS)
source venv/bin/activate

# Activate (Windows)
venv\Scripts\activate
```

### 2b. Install dependencies

```bash
pip install -r requirements.txt
```

This installs:
- `flask` + `flask-cors` — Web framework
- `langchain` + `langchain-core` — AI orchestration
- `langchain-openai` — OpenAI integration
- `langchain-google-genai` — Gemini integration
- `langchain-groq` — Groq/Llama3 integration
- `pydantic` — Output validation
- `python-dotenv` — Environment variable loading
- `reportlab` — PDF generation

### 2c. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env`:
```env
FLASK_ENV=development
FLASK_DEBUG=true
SECRET_KEY=your-secret-key-here
PORT=5000

OPENAI_API_KEY=sk-...
GOOGLE_API_KEY=AIza...
GROQ_API_KEY=gsk_...

DATABASE_PATH=smartsupport.db
```

### 2d. Start the backend server

```bash
python app.py
```

Expected output:
```
✅ Database initialized: smartsupport.db
🚀 SmartSupport AI Backend running on http://localhost:5000
```

### 2e. Verify backend health

```bash
curl http://localhost:5000/api/health
# {"service":"SmartSupport AI","status":"ok","version":"1.0.0"}
```

---

## Step 3: Frontend Setup

### 3a. Install pnpm (if not installed)

```bash
npm install -g pnpm
```

### 3b. Install frontend dependencies

```bash
cd ../smartsupport-frontend
pnpm install
```

### 3c. Configure API endpoint (optional)

By default the frontend connects to `http://localhost:5000`.
To change this, create `smartsupport-frontend/.env`:

```env
VITE_API_URL=http://localhost:5000
```

### 3d. Start the development server

```bash
pnpm dev
```

The app will be available at `http://localhost:5173`.

---

## Step 4: First Use

1. Open `http://localhost:5173`
2. Click **Launch App** or go to **Dashboard**
3. Toggle **Demo Mode** (no API keys needed) OR enter your API keys in the **API Keys** panel
4. Type a support query, e.g.: `"My order has not arrived and I want a refund."`
5. Select a **Primary Model** (Gemini recommended)
6. Click **Analyze Ticket**
7. View results, comparison table, and recommendation

---

## Production Build (Frontend)

```bash
cd smartsupport-frontend
pnpm build
# Output in: smartsupport-frontend/dist/
```

Serve the built files with any static host (Vercel, Netlify, Nginx).

---

## Troubleshooting

### Backend won't start

```bash
# Verify Python version
python3 --version  # must be 3.10+

# Check all packages installed
pip list | grep langchain

# Check port is free
lsof -i :5000
```

### API key errors

- OpenAI key starts with `sk-`
- Gemini key starts with `AIza`
- Groq key starts with `gsk_`
- Keys can also be pasted in the Dashboard UI without setting `.env`

### Frontend can't reach backend

- Ensure backend is running on port 5000
- Check for CORS issues in browser console
- Verify `VITE_API_URL` in frontend `.env` matches backend URL

### PDF report download fails

```bash
pip install reportlab --upgrade
```
