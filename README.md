# SmartFAQ AI — Intelligent Question & Answer Assistant

A modern, full-stack AI-powered FAQ Chatbot web application built with **React**, **Tailwind CSS**, **Framer Motion**, **FastAPI**, **NLTK**, **Scikit-learn (TF-IDF + Cosine Similarity)**, and **SQLite**.

---

## Features

- **Modern AI SaaS Design**: Deep Indigo (`#4338CA`), Electric Purple (`#8B5CF6`), Cyan (`#06B6D4`), Light Lavender (`#F8F7FF`), Dark Navy (`#172554`), glassmorphism cards, smooth Framer Motion animations, custom 3D AI visuals, and persistent **Light & Dark Mode**.
- **Real NLP Matching Pipeline**:
  1. Receive user question
  2. Lowercase normalization
  3. Punctuation & symbol cleanup
  4. NLTK tokenization (`word_tokenize`)
  5. Stop-word removal (English + ES/FR/DE/HI)
  6. Lemmatization (`WordNetLemmatizer`) & stemming (`PorterStemmer`)
  7. TF-IDF vectorization (word 1–2 n-grams + char 3–5 n-grams)
  8. Cosine similarity matching against active FAQs
  9. Configurable confidence threshold (returns helpful fallback when score is below threshold)
  10. Instant verified answer with expandable **NLP Pipeline Trace** inside every chat bubble
- **Interactive Chatbot Interface** (Full page `/chat` + Floating Responsive Widget):
  - Welcome message, quick reply chips, suggested follow-up questions, live autocomplete suggestions
  - Typing indicator with animated dots, timestamps, copy answer, clear chat
  - **Voice Input** (Web Speech Recognition API) & **Text-to-Speech** (SpeechSynthesis API)
  - **Multilingual Support**: English, Spanish, French, German, and Hindi
  - **Persistent Chat History** saved in SQLite per browser session
  - **Feedback System**: Helpful / Not Helpful ratings linked directly to Admin analytics
  - **Export Chat**: Download conversations as **TXT** or formatted **PDF**
- **8 Predefined FAQ Categories** with live keyword search and accordion browser:
  - General Questions, Education, Technology, Products & Services, Account Support, Payment & Billing, Technical Support, Contact & Help
- **Protected Admin Dashboard** (`/admin`):
  - PBKDF2-HMAC-SHA256 password hashing + HMAC-SHA256 signed JWT bearer auth
  - Real-time KPI cards & **Recharts** analytics (14-day trend area chart, resolution pie chart, category hits bar chart)
  - Full **CRUD** for FAQs (with duplicate prevention and Spanish translation support) and Categories
  - **One-click turn Unanswered Questions into new FAQs**
  - Review user feedback, contact form submissions, and full conversation transcripts
  - Configure similarity threshold slider, welcome message, fallback message, rebuild TF-IDF index, and test queries in the **Live NLP Test Playground**

---

## Default Admin Credentials

- **URL**: `http://localhost:5173/admin` (dev) or `http://localhost:8000/admin` (production bundle)
- **Username**: `admin`
- **Password**: `SmartFAQ@2026`

> Change the password and set `SMARTFAQ_SECRET_KEY` in production!

---

## Project Structure

```
smartfaq-ai/
├── backend/
│   ├── main.py              # FastAPI REST API + SPA static serving
│   ├── nlp_engine.py        # NLTK preprocessing, TF-IDF & Cosine Similarity engine
│   ├── database.py          # SQLite schema & connection helper
│   ├── seed_data.py         # 8 categories, 34 multilingual FAQs, demo chats & default admin
│   ├── auth.py              # PBKDF2 password hashing & JWT token utilities
│   ├── requirements.txt     # Python dependencies
│   └── smartfaq.db          # Auto-created SQLite database on first start
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js       # Proxies /api to http://127.0.0.1:8000
│   ├── public/images/       # Custom 3D AI illustrations (hero-ai.jpg, nlp-banner.jpg)
│   └── src/
│       ├── App.jsx
│       ├── index.css
│       ├── lib/             # api.js, i18n.js, exportChat.js
│       └── components/
│           ├── Navbar.jsx
│           ├── LandingPage.jsx
│           ├── ChatInterface.jsx
│           ├── FloatingWidget.jsx
│           └── AdminDashboard.jsx
├── start.bat                # Quick start script (Windows)
└── README.md
```

---

## Quick Start (Local Development)

### Option A: One-Click (Windows)
Double-click `start.bat` — it starts the FastAPI backend on `http://127.0.0.1:8000` (which also serves the pre-built production frontend!).

### Option B: Manual Setup (Backend + Frontend Dev Servers)

**1. Backend (FastAPI + NLP):**
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -r requirements.txt
python -c "import nltk; [nltk.download(p) for p in ('punkt','punkt_tab','stopwords','wordnet')]"
uvicorn main:app --reload --port 8000
```
API docs (Swagger UI): `http://127.0.0.1:8000/docs`

**2. Frontend (React + Vite):**
```powershell
cd frontend
npm install
npm run dev
```
Open: `http://localhost:5173`

### Production Build
```powershell
cd frontend
npm run build
```
Then run only the FastAPI backend — it automatically detects and serves `frontend/dist` at `http://localhost:8000`.

---

## Key REST API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/health` | Public | Engine status & NLTK info |
| `GET` | `/api/stats` | Public | Landing page live stats |
| `GET` | `/api/categories` | Public | List categories with FAQ counts |
| `GET` | `/api/faqs?category=&search=&lang=` | Public | Browse & search localized FAQs |
| `POST` | `/api/chat` | Public | Match question via TF-IDF + cosine similarity & save history |
| `POST` | `/api/suggest` | Public | Live smart autocomplete suggestions |
| `GET` | `/api/conversations/{session_id}` | Public | List user chat history |
| `DELETE` | `/api/conversations/{session_id}/{id}` | Public | Delete saved conversation |
| `POST` | `/api/feedback` | Public | Submit helpful / not helpful rating |
| `POST` | `/api/contact` | Public | Submit Contact Us message |
| `POST` | `/api/admin/login` | Public | Authenticate admin & return JWT token |
| `GET` | `/api/admin/analytics` | Admin | KPIs, trends, category hits, top FAQs, unanswered & feedback |
| `GET/POST/PUT/DELETE` | `/api/admin/faqs` | Admin | Manage FAQs (auto-rebuilds NLP index) |
| `POST/PUT/DELETE` | `/api/admin/categories` | Admin | Manage FAQ categories |
| `GET/PUT` | `/api/admin/settings` | Admin | Threshold, welcome & fallback settings |
| `POST` | `/api/admin/nlp-test` | Admin | Test query in NLP Playground |
| `POST` | `/api/admin/reindex` | Admin | Manually rebuild TF-IDF matrix |

---

## Environment Variables (Production)

- `SMARTFAQ_SECRET_KEY`: Strong random secret for signing JWT admin tokens.
- `SMARTFAQ_DB_PATH`: Custom path to the SQLite database file (swap to PostgreSQL driver for multi-replica enterprise scaling).
- `VITE_API_BASE`: Optional frontend API base URL if frontend and backend are hosted on separate domains (e.g. Vercel + Render/Railway).

## Deployment Notes

- **Backend**: Deploy `backend/` on Render, Railway, Fly.io, or any Docker host using:
  `uvicorn main:app --host 0.0.0.0 --port $PORT`
- **Frontend**: Deploy `frontend/` on Vercel or Netlify with build command `npm run build`, output directory `dist`, and `VITE_API_BASE` pointing to your deployed API URL.
- **Single-Server**: Run `npm run build` inside `frontend/` and serve everything from FastAPI on a single host/port.
