# 🐦 TalxBird
**AI-Powered Recruitment Platform with Fairness-Aware Multi-Agent Orchestration (FAOM)**
[![Python](https://img.shields.io/badge/Python-3.11-blue?logo=python)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-green?logo=fastapi)](https://fastapi.tiangolo.com)
[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)](https://nextjs.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-blue?logo=postgresql)](https://postgresql.org)
[![Redis](https://img.shields.io/badge/Redis-7-red?logo=redis)](https://redis.io)
---
## 📖 Overview
TalxBird is a full-stack AI-powered recruitment platform that automates candidate-job
matching using the **Fairness-Aware Multi-Agent Orchestration Model (FAOM)** — a novel
orchestration framework that ensures demographic fairness, eliminates redundant AI calls,
and adapts workflows in real-time.
---
## ✨ Key Features
- 🤖 **Autonomous Career Agent** — monitors new jobs and auto-applies when score ≥ threshold
- 📊 **4-Factor Match Scoring** — Exact Skills (40%) + Semantic (30%) + Experience (15%) + Domain (15%)
- 🔐 **PII Firewall** — demographic data stripped before every LLM call (DPR = 1.0, CCM = 99.76%)
- 💰 **Budget Engine** — proactive token cost estimation before each AI call
- 🔁 **Hash-based Deduplication** — eliminates redundant LLM calls (saves 30.78% tokens)
- ⚡ **Adaptive Decisions** — Continue / Retry / Sleep / Re-route / Human Review / Reject
- 🌐 **Multi-provider AI Gateway** — OpenAI, Anthropic, Google Gemini with fallback engine
- 📡 **Real-time Updates** — WebSocket + Firebase FCM notifications
- 👁️ **Human Review Escalation** — automatic escalation after retry exhaustion
---
## 🛠️ Tech Stack
| Layer | Technologies |
|---|---|
| **Backend** | Python, FastAPI, SQLAlchemy, Alembic, Celery |
| **Frontend** | Next.js 14, TypeScript, React 18, Tailwind CSS, shadcn/ui |
| **Database** | PostgreSQL + pgvector, Redis |
| **AI Providers** | OpenAI (GPT-4o), Anthropic (Claude), Google Gemini |
| **Storage** | AWS S3 |
| **Auth** | JWT, bcrypt |
| **Notifications** | Firebase FCM, WebSockets, SMTP |
| **Infra** | Docker, Docker Compose |
---
## 🚀 Getting Started
### Prerequisites
- Python 3.11+
- Node.js 18+
- PostgreSQL 15+
- Redis 7+
### 1. Clone & configure
```bash
git clone https://github.com/Hitarth3853/TalxBird.git
cd TalxBird
cp .env.example .env
# Fill in your actual API keys in .env
2. Backend
bash


cd backend
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # Linux/Mac
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload
3. Frontend
bash


# From project root
npm install
npm run dev
4. Celery Worker
bash


cd backend
celery -A app.celery_app worker --loglevel=info
Service	URL
Frontend	http://localhost:3000
Backend API	http://localhost:8000
API Docs (Swagger)	http://localhost:8000/docs
🔬 FAOM Research Results
Counterfactual Fairness Evaluation
1,500 executions — 50 real resumes × 6 demographic variants × 5 benchmark jobs

Metric	Result	Ideal
Mean Score Delta |ΔS|	0.0000 pts	0.0
Decision Consistency (CCM)	99.76%	100%
Demographic Parity Ratio (DPR)	1.0000	1.0
Equal Opportunity Difference	0.40%	0%
FAOM vs Sequential Baseline (15 scenarios each)
Metric	FAOM	Baseline	Improvement
Completion Rate	86.67%	73.33%	+18.19%
Token Consumption	8,120	11,730	−30.78%
AI Requests	8	11	−27.27%
Avg Execution Time	82.73 ms	118.97 ms	−30.46%
Wasted AI Calls	0	3	−3 calls
📁 Project Structure


TalxBird/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI entry point
│   │   ├── models.py            # SQLAlchemy models
│   │   ├── routes/              # API endpoints
│   │   └── services/            # AI agents & business logic
│   │       ├── ai_gateway.py    # Multi-provider LLM gateway
│   │       ├── matching_engine.py
│   │       ├── budget_engine.py
│   │       └── token_optimizer.py
│   ├── experiments/             # FAOM research experiments
│   └── requirements.txt
├── app/                         # Next.js App Router pages
├── components/                  # Shared React components
├── .env.example                 # Environment variable template
├── docker-compose.yml
└── README.md
🤝 Contributing
Fork the repository
Create a feature branch (git checkout -b feature/your-feature)
Commit your changes (git commit -m 'Add some feature')
Push to the branch (git push origin feature/your-feature)
Open a Pull Request
📄 License
MIT License — see 
LICENSE
 for details.

Built with ❤️  |  TalxBird — Fairness-First AI Recruitment
```
