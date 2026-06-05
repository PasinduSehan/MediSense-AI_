# MediSense AI v2.0 — Production Healthcare SaaS

Premium AI-powered medical report and prescription intelligence platform.

> **✅ NEW:** Upload & Analyze feature fully fixed with Groq API integration!
> 
> **📖 Start here:** [GETTING_STARTED.md](./GETTING_STARTED.md) → [API_KEYS_SETUP_CARD.md](./API_KEYS_SETUP_CARD.md)

## What's new in v2

- **Auth:** Register, login, OTP verification, forgot/reset password, Google OAuth hook, JWT, roles (user/admin)
- **UI:** Framer Motion, glassmorphism, animated sidebar, Recharts analytics, floating AI coach
- **State:** Zustand + React Query + Axios
- **Forms:** React Hook Form + Zod
- **Features:** Symptom checker, pharmacy map demo, wellness plans, admin console, PWA
- **Backend:** Expanded models, auth routes, health analytics, admin API, AI engine scaffold (OpenAI/LangChain ready)
- **Upload & Analyze:** ✅ NEW - File upload with OCR, PDF extraction, AI analysis, Groq API fallback

## 🚀 Quick Start

### Frontend
```bash
cd frontend
npm install
npm run dev
```

- Landing: http://localhost:5173
- **Demo login:** any email + password (8+ chars)
- **Admin:** `admin@medisense.ai` / `Admin123!` (with live API)
- **OTP demo:** `123456`
- **Guest:** "Continue as demo guest" on login

### Backend
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env

# Add API key to .env
echo "OPENAI_API_KEY=sk-..." >> .env

uvicorn app.main:app --reload --port 8000
```

Set `frontend/.env`:
```
VITE_USE_MOCK=true
VITE_API_URL=http://localhost:8000
```

## 📚 Documentation

### 🆘 Troubleshooting (If Upload Isn't Working)
- **[ANALYZE_BUTTON_FIX.md](./ANALYZE_BUTTON_FIX.md)** - Complete fix guide with testing matrix (10.3 KB)
- **[DEBUG_ANALYZE_BUTTON.md](./DEBUG_ANALYZE_BUTTON.md)** - Step-by-step debugging (8.0 KB)

### Getting Started
- **[GETTING_STARTED.md](./GETTING_STARTED.md)** ⭐ **START HERE** - Quick setup & navigation (7.6 KB)
- **[API_KEYS_SETUP_CARD.md](./API_KEYS_SETUP_CARD.md)** - 5-minute API key setup (6.3 KB)

### Complete Guides
- **[DOCUMENTATION_INDEX.md](./DOCUMENTATION_INDEX.md)** - Navigation guide for all docs (11.5 KB)
- **[SESSION_SUMMARY.md](./SESSION_SUMMARY.md)** - What was fixed & how (13.5 KB)
- **[UPLOAD_AND_GROQ_FIX.md](./UPLOAD_AND_GROQ_FIX.md)** - Complete setup guide (7.3 KB)
- **[API_INTEGRATION_GUIDE.md](./API_INTEGRATION_GUIDE.md)** - Advanced API reference (11.5 KB)

### Reference
- **[QUICK_START_UPLOAD_FIX.md](./QUICK_START_UPLOAD_FIX.md)** - Visual quick reference (5.4 KB)
- **[BEFORE_AFTER_COMPARISON.md](./BEFORE_AFTER_COMPARISON.md)** - What was fixed (8.9 KB)
- **[FINAL_SUMMARY.md](./FINAL_SUMMARY.md)** - Project overview (9.9 KB)

**Total:** 12 guides | 99 KB | Everything documented for success!

## Routes

| Route | Description |
|-------|-------------|
| `/` | Marketing landing |
| `/auth/*` | Login, register, OTP, reset |
| `/dashboard` | Main health hub + uploads ✅ **NEW Upload & Analyze** |
| `/analytics` | Charts & AI insights |
| `/assistant` | Symptom checker + chat |
| `/pharmacy` | Nearby pharmacies (Maps link) |
| `/wellness` | Plans & notifications |
| `/admin` | Admin console (admin role) |
| `/reports` | Medical history + analysis |

## ✨ Features

### Upload & Analyze (NEW!)
- ✅ Upload images (JPG, PNG) with OCR
- ✅ Upload PDFs with multi-page support
- ✅ Upload text files directly
- ✅ Extract medical data automatically
- ✅ AI-powered analysis (OpenAI + Groq fallback)
- ✅ Risk assessment & condition detection
- ✅ Drug interaction checking
- ✅ PDF export & WhatsApp sharing

### Core Features
- ✅ Medical Report Analysis
- ✅ Prescription Parsing & Interaction Checking
- ✅ Drug Interaction Alerts
- ✅ Health Analytics Dashboard
- ✅ Symptom Checker
- ✅ Wellness Plans
- ✅ Medication Reminders
- ✅ Secure Authentication

## 🔌 API Providers

- **OpenAI** (Primary) - Recommended
- **Groq** (Fallback) - Cost-effective alternative
- **Mock Mode** (Testing) - No API key needed

Auto-failover: OpenAI → Groq → Mock

## Deploy

- **Vercel:** `frontend/` → `npm run build`
- **Render/Railway:** `backend/` + Neon `DATABASE_URL`
- **Redis/Celery:** Optional; configure `REDIS_URL` for caching & background email jobs

## 📖 Getting Help

| Need | Read |
|------|------|
| Get it running NOW | [API_KEYS_SETUP_CARD.md](./API_KEYS_SETUP_CARD.md) |
| Understand what's new | [QUICK_START_UPLOAD_FIX.md](./QUICK_START_UPLOAD_FIX.md) |
| Complete setup guide | [UPLOAD_AND_GROQ_FIX.md](./UPLOAD_AND_GROQ_FIX.md) |
| Advanced API integration | [API_INTEGRATION_GUIDE.md](./API_INTEGRATION_GUIDE.md) |
| Documentation navigation | [DOCUMENTATION_INDEX.md](./DOCUMENTATION_INDEX.md) |

## Disclaimer

Educational prototype — not a medical device. Always consult licensed healthcare professionals.
"# MediSense-AI_" 
