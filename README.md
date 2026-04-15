# ReguLens AI — Copilot for Regulatory Compliance

> **AI-Powered Regulatory Gap Analysis** | FinTech & Enterprise AI | Team CodeNeeti

Automatically analyze internal bank policies against regulatory circulars (RBI, SEBI, GDPR, HIPAA, ISO 27001) using semantic AI — reducing 3–5 days of manual review to minutes.

---

## 🏗 Architecture

```
compliance-copilot/
├── backend/                        FastAPI + Python
│   ├── app/
│   │   ├── main.py                 App entry, CORS, routing
│   │   ├── core/
│   │   │   ├── config.py           Settings (thresholds, JWT, DB)
│   │   │   ├── database.py         SQLAlchemy + SQLite
│   │   │   └── security.py         JWT + bcrypt
│   │   ├── models/
│   │   │   ├── user.py             User model
│   │   │   ├── analysis.py         Analysis + ChatMessage
│   │   │   └── project.py          Project workspace + links
│   │   ├── services/
│   │   │   ├── preprocessing.py    PDF extraction + clause chunking
│   │   │   ├── nlp_engine.py       SentenceTransformers + FAISS + keyword boost
│   │   │   └── rag_service.py      Gemini API + rule-based fallback
│   │   └── api/routes/
│   │       ├── auth.py             Signup, login, profile
│   │       ├── analysis.py         Upload + background analysis
│   │       ├── chat.py             Context-aware AI chat
│   │       ├── projects.py         Project workspace CRUD
│   │       └── reports.py          CSV export
│   ├── data/                       Sample PDFs (created by setup_demo.py)
│   ├── setup_demo.py               Creates demo user + sample PDFs
│   ├── requirements.txt
│   └── Dockerfile
│
└── frontend/                       React + Vite
    ├── src/
    │   ├── App.jsx                 Router + auth guard
    │   ├── store/index.js          Zustand (auth, theme, settings, notifications)
    │   ├── utils/api.js            Axios + interceptors
    │   ├── styles/global.css       Dark/light theme, navy+white palette
    │   ├── components/layout/
    │   │   └── AppLayout.jsx       Sidebar + header + notifications
    │   └── pages/
    │       ├── AuthPage.jsx        Sign in / Sign up
    │       ├── DashboardPage.jsx   Live stats + recent analyses
    │       ├── ProjectsPage.jsx    Workspace management
    │       ├── AnalyzePage.jsx     PDF upload + framework config
    │       ├── ResultsPage.jsx     Charts + clauses + AI chat
    │       ├── HistoryPage.jsx     Analysis history + search + export
    │       └── SettingsPage.jsx    Profile + thresholds + Responsible AI
    ├── vite.config.js              Proxy /api → localhost:8000
    ├── package.json
    └── Dockerfile
```

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- Python 3.11+
- Node.js 20+

### Step 1 — Backend

```bash
cd compliance-copilot/backend

# Create virtual environment
python -m venv venv

# Activate
# Windows:
venv\Scripts\activate
# Mac/Linux:
source venv/bin/activate

# Install dependencies (takes 3-5 min first time — downloads SentenceTransformers)
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Optional: add GEMINI_API_KEY=your_key for richer AI explanations

# Create demo user + sample PDFs
python setup_demo.py

# Start server
uvicorn app.main:app --reload --port 8000
# API docs → http://localhost:8000/api/docs
```

### Step 2 — Frontend

```bash
cd compliance-copilot/frontend

npm install
npm run dev
# App → http://localhost:3000
```

### Step 3 — Login

Open **http://localhost:3000** and sign in with:
- Email: `demo@bank.com`
- Password: `demo1234`

---

## 🐳 Docker (Easiest)

```bash
cd compliance-copilot
docker-compose up --build
# Open http://localhost:3000
```

---

## ✅ Features

| Feature | Status |
|---------|--------|
| Sign In / Sign Up (JWT) | ✅ |
| Dark / Light mode | ✅ |
| Navy blue & white theme | ✅ |
| Dashboard with live stats | ✅ |
| Project workspaces | ✅ |
| PDF drag & drop upload | ✅ |
| Multi-framework support (RBI/SEBI/GDPR/HIPAA/ISO27001/SOC2/Basel III/PCI DSS) | ✅ |
| Semantic clause analysis (SentenceTransformers + FAISS) | ✅ |
| Keyword-boosted scoring for regulatory domain accuracy | ✅ |
| Fully / Partially / Not Addressed classification | ✅ |
| Human-in-the-loop review flags | ✅ |
| Risk domain detection (10 domains) | ✅ |
| Per-clause recommendations | ✅ |
| Pie chart + Bar chart + Radar chart | ✅ |
| Domain breakdown grid | ✅ |
| AI compliance chat (Gemini + fallback) | ✅ |
| CSV export (audit-ready) | ✅ |
| In-app notifications | ✅ |
| Analysis history with search & filter | ✅ |
| Settings page (thresholds, profile, theme) | ✅ |
| Responsible AI safeguards | ✅ |
| Background task processing | ✅ |
| Docker + docker-compose | ✅ |

---

## 🧠 How the AI Works

```
Regulatory PDF → PyMuPDF extraction → Clause chunking
Policy PDF     → PyMuPDF extraction → Clause chunking
                         ↓
          SentenceTransformers (all-MiniLM-L6-v2)
                 Sentence embeddings
                         ↓
              FAISS Inner Product Index
              Cosine similarity search
                         ↓
         Keyword-boosted scoring (+0–8%)
         Domain detection (MFA, Encryption…)
                         ↓
         Compliance Classification:
         ≥ 0.85 → Fully Compliant (Low Risk)
         0.65–0.85 → Partially Compliant (Medium)
         < 0.65 → Not Addressed (High Risk)
                         ↓
         Human-review flag (borderline ±8%)
                         ↓
         RAG Explanation (Gemini / fallback)
                         ↓
         Dashboard + Charts + AI Chat + CSV Export
```

---

## 🛡 Responsible AI

- **Closed document system** — no external internet during analysis
- **No autonomous updates** — all outputs require human validation
- **Full traceability** — exact clause + similarity score shown for every result
- **Confidence flagging** — borderline clauses flagged for manual review
- **Audit logs** — CSV export for regulatory submission

---

## 🔧 Configuration (.env)

```env
SECRET_KEY=change-this-to-a-random-64-char-string
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440
DATABASE_URL=sqlite:///./compliance_copilot.db
GEMINI_API_KEY=                    # Optional — for richer AI explanations
FULLY_COMPLIANT_THRESHOLD=0.85
PARTIALLY_COMPLIANT_THRESHOLD=0.65
UPLOAD_DIR=./uploads
```

---

## 🏦 Use Cases

- **Commercial banks** — RBI circular compliance review
- **NBFCs & Fintechs** — Regulatory gap analysis with limited compliance staff
- **Legal & Risk teams** — Policy mapping for new regulations
- **External auditors** — Pre-audit policy verification
- **Global enterprises** — Multi-framework GDPR, HIPAA, ISO 27001 compliance

---

## 👥 Team CodeNeeti

- Chaturved Mudagi
- Prajakta Dupargude
- Mansi Halkude
- Kaivalya Nakhate

**N.K. Orchid College of Engineering & Technology — CSE**
*VishwaNova CodeNeeti Competition*
