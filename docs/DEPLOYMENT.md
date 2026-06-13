# Deployment Guide — SmartSupport AI

## Option 1: Local Development (Default)

```bash
# Terminal 1: Backend
cd backend && source venv/bin/activate && python app.py

# Terminal 2: Frontend
cd smartsupport-frontend && pnpm dev
```

---

## Option 2: Docker Compose (Recommended for Production)

### `docker-compose.yml`

```yaml
version: '3.9'

services:
  backend:
    build: ./backend
    ports:
      - "5000:5000"
    environment:
      - FLASK_ENV=production
      - FLASK_DEBUG=false
      - SECRET_KEY=${SECRET_KEY}
      - OPENAI_API_KEY=${OPENAI_API_KEY}
      - GOOGLE_API_KEY=${GOOGLE_API_KEY}
      - GROQ_API_KEY=${GROQ_API_KEY}
      - DATABASE_PATH=/data/smartsupport.db
    volumes:
      - db_data:/data
    restart: unless-stopped

  frontend:
    build: ./smartsupport-frontend
    ports:
      - "80:80"
    depends_on:
      - backend
    environment:
      - VITE_API_URL=http://backend:5000
    restart: unless-stopped

volumes:
  db_data:
```

### `backend/Dockerfile`

```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 5000
CMD ["python", "app.py"]
```

### `smartsupport-frontend/Dockerfile`

```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
RUN npm install -g pnpm
COPY package.json pnpm-lock.yaml ./
RUN pnpm install
COPY . .
RUN pnpm build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf
EXPOSE 80
```

### `smartsupport-frontend/nginx.conf`

```nginx
events {}
http {
  include mime.types;
  server {
    listen 80;
    root /usr/share/nginx/html;
    index index.html;
    location / { try_files $uri $uri/ /index.html; }
    location /api/ { proxy_pass http://backend:5000; }
  }
}
```

### Deploy with Docker

```bash
cp backend/.env.example .env
# Fill in SECRET_KEY, OPENAI_API_KEY, GOOGLE_API_KEY, GROQ_API_KEY

docker-compose up -d
# App available at http://localhost
```

---

## Option 3: Railway (One-Click Cloud Deploy)

### Backend on Railway

1. Push `backend/` to a GitHub repo
2. Go to https://railway.app → **New Project** → **Deploy from GitHub**
3. Select your repo, set root to `/backend`
4. Add environment variables:
   ```
   OPENAI_API_KEY=...
   GOOGLE_API_KEY=...
   GROQ_API_KEY=...
   SECRET_KEY=...
   PORT=5000
   ```
5. Railway auto-detects Flask and deploys
6. Copy the generated URL (e.g. `https://smartsupport-api.up.railway.app`)

### Frontend on Vercel

```bash
cd smartsupport-frontend
echo "VITE_API_URL=https://smartsupport-api.up.railway.app" > .env.production
pnpm build
npx vercel --prod
```

Or connect the GitHub repo to Vercel directly with env var `VITE_API_URL` set in the Vercel dashboard.

---

## Option 4: AWS EC2

```bash
# On EC2 instance (Ubuntu 22.04)
sudo apt update && sudo apt install -y python3-pip nodejs npm nginx

# Backend
cd backend
pip3 install -r requirements.txt
pip3 install gunicorn

# Run with gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 "app:create_app()"

# Frontend
cd smartsupport-frontend
npm install -g pnpm
pnpm install && pnpm build
sudo cp -r dist/* /var/www/html/

# Nginx config (same as Docker version above)
sudo nginx -s reload
```

---

## Environment Variables Reference

| Variable | Required | Description |
|---|---|---|
| `SECRET_KEY` | ✅ Prod | Flask session secret |
| `OPENAI_API_KEY` | ⬜ | OpenAI API key |
| `GOOGLE_API_KEY` | ⬜ | Google AI Studio key |
| `GROQ_API_KEY` | ⬜ | Groq API key |
| `DATABASE_PATH` | ⬜ | SQLite path (default: `smartsupport.db`) |
| `PORT` | ⬜ | Backend port (default: `5000`) |
| `FLASK_ENV` | ⬜ | `development` or `production` |
| `FLASK_DEBUG` | ⬜ | `true` or `false` |
| `VITE_API_URL` | ⬜ | Frontend → backend URL |

---

## Monitoring & Logs

```bash
# Backend logs (development)
python app.py 2>&1 | tee logs/app.log

# Backend logs (gunicorn)
gunicorn -w 4 -b 0.0.0.0:5000 "app:create_app()" \
  --access-logfile logs/access.log \
  --error-logfile logs/error.log

# Docker logs
docker-compose logs -f backend
```

---

## Database Backup

```bash
# Backup SQLite
cp smartsupport.db backups/smartsupport_$(date +%Y%m%d).db

# Restore
cp backups/smartsupport_20241101.db smartsupport.db
```

---

## Performance Tuning

| Setting | Value | Notes |
|---|---|---|
| Gunicorn workers | `CPU × 2 + 1` | e.g. 4 CPUs → 9 workers |
| ThreadPoolExecutor | `max_workers=3` | One per AI model (fixed) |
| Max request size | `16MB` | Adjust in `app.config` |
| SQLite WAL mode | Enable for concurrency | `PRAGMA journal_mode=WAL` |
