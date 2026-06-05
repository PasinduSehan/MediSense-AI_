# 🔑 API Keys Setup Card

## Quick Reference

```
🔴 NONE           → USE_MOCK_AI=true     (testing only)
🟡 OPENAI ONLY    → Use OpenAI           (recommended)  
🟢 OPENAI + GROQ  → Failover support     (best)
```

---

## Step-by-Step Setup

### 1️⃣ Create `.env` in `backend/` folder

```bash
cp backend/.env.example backend/.env
```

### 2️⃣ Get OpenAI API Key

```
1. Go to: https://platform.openai.com/api-keys
2. Sign in or create account
3. Click "Create new secret key"
4. Copy the key (starts with "sk-")
5. Paste into .env:
   OPENAI_API_KEY=sk-...your-key...
```

### 3️⃣ (Optional) Get Groq API Key

```
1. Go to: https://console.groq.com/
2. Sign up
3. Navigate to "API Keys"  
4. Click "Create New Key"
5. Copy key (starts with "grok-")
6. Paste into .env:
   GROK_API_KEY=grok-...your-key...
```

### 4️⃣ Set other required fields

```env
# .env file
DATABASE_URL=postgresql://user:pass@localhost:5432/medisense
SECRET_KEY=your-secret-key-here
USE_MOCK_AI=false
CORS_ORIGINS=http://localhost:5173
FRONTEND_URL=http://localhost:5173
REDIS_URL=redis://localhost:6379/0
```

### 5️⃣ Start services

```bash
# Terminal 1: Backend
cd backend
python -m uvicorn app.main:app --reload

# Terminal 2: Frontend  
cd frontend
npm run dev
```

---

## Configuration Cheat Sheet

| Config | Value | Purpose |
|--------|-------|---------|
| `OPENAI_API_KEY` | `sk-...` | OpenAI GPT-4o access |
| `GROK_API_KEY` | `grok-...` | Groq fallback provider |
| `GROK_API_URL` | `https://api.grok.com/v1/chat/completions` | Groq endpoint |
| `GROK_MODEL` | `grok-1` | Which Groq model to use |
| `USE_MOCK_AI` | `true`/`false` | Use demo data (no API needed) |
| `DATABASE_URL` | postgresql://... | PostgreSQL connection |
| `SECRET_KEY` | random string | JWT signing key |

---

## How It Works

```
Upload File
    ↓
[Extract Text]
    ├─ OCR on images
    ├─ PDF parser
    └─ Direct text
    ↓
[Use API Provider]
    ├─ Try: OpenAI (fastest)
    ├─ Try: Groq (if OpenAI fails)
    └─ Use: Mock (if both fail/disabled)
    ↓
[Show Results]
    ├─ Simplified report
    ├─ Drug interactions
    └─ AI recommendations
```

---

## Testing Modes

### Mode 1: MOCK (Development)
```env
USE_MOCK_AI=true
OPENAI_API_KEY=
GROK_API_KEY=
```
✅ No API needed
✅ Demo data returned
❌ Always same result

### Mode 2: OpenAI (Production)
```env
USE_MOCK_AI=false
OPENAI_API_KEY=sk-xxx
GROK_API_KEY=
```
✅ Real AI analysis
✅ Accurate results
⚠️ Costs per API call

### Mode 3: OpenAI + Groq (Most Reliable)
```env
USE_MOCK_AI=false
OPENAI_API_KEY=sk-xxx
GROK_API_KEY=grok-xxx
```
✅ Best accuracy
✅ Fallback support
✅ Fail-safe system

---

## Verify Setup

### Check Backend
```bash
cd backend
# Should show: "Uvicorn running on http://127.0.0.1:8000"
# Look for: Successful startup messages
```

### Check Frontend
```bash
cd frontend
# Should show: "Local: http://localhost:5173"
```

### Test Upload
1. Go to http://localhost:5173
2. Click "Medical Report" on Dashboard
3. Upload any image/PDF
4. Click "Analyze"
5. ✅ Should show results in "Your Results" section

---

## Troubleshooting

### ❌ "API key invalid"
```
✓ Copy key exactly (no extra spaces)
✓ Key should start with "sk-" (OpenAI) or "grok-" (Groq)
✓ Check key hasn't expired in dashboard
✓ Verify correct permissions in API settings
```

### ❌ "Connection refused"
```
✓ Check backend is running (port 8000)
✓ Check frontend is running (port 5173)
✓ Check .env DATABASE_URL is correct
✓ Check Redis is running (if using)
```

### ❌ "Could not extract text"
```
✓ Try a clearer image
✓ Try a different PDF
✓ Try with text file (.txt)
✓ Check file size < 25MB
```

### ❌ "Results not showing"
```
✓ Check browser console (F12)
✓ Check Network tab for API errors
✓ Try Mock mode first (USE_MOCK_AI=true)
✓ Check backend logs for [UPLOAD] tags
```

---

## File Locations

```
backend/
├── .env              ← YOUR API KEYS GO HERE
├── .env.example      ← Template (don't edit)
└── app/
    ├── config.py     ← Reads .env file
    ├── routers/
    │   ├── upload.py     ← File extraction
    │   └── report.py     ← Analysis
    └── services/
        └── ai_service.py ← API calls

frontend/
├── src/
│   ├── pages/
│   │   └── Dashboard.jsx ← Upload UI
│   └── components/
│       └── upload/
│           └── UploadZone.jsx
```

---

## Security Tips

🔒 **NEVER commit .env to git**
```bash
echo ".env" >> backend/.gitignore
```

🔒 **Keep API keys private**
- Don't share in messages/emails
- Regenerate if accidentally exposed

🔒 **Rotate keys regularly**
- Create new keys monthly
- Delete old ones from API dashboard

🔒 **Use separate keys per environment**
- Dev key (free tier)
- Production key (paid tier)

---

## Cost Estimation

### OpenAI
- $0.01 - $0.05 per medical report analysis
- Depends on report length
- Check: https://openai.com/pricing

### Groq
- Generally free tier available
- Great fallback option

### Your Cost
- Start with mock mode (free)
- Test with $5 OpenAI credit (free tier)
- Upgrade when going production

---

## Getting Help

**Can't find your API key?**
1. OpenAI: https://platform.openai.com/api-keys
2. Groq: https://console.groq.com/keys

**API key not working?**
1. Copy again (exactly)
2. Check dashboard for valid status
3. Try regenerating new key
4. Check quota limits

**Still stuck?**
- Check `UPLOAD_AND_GROQ_FIX.md`
- Check backend logs with `[UPLOAD]` tags
- Try mock mode: `USE_MOCK_AI=true`

---

## ✅ Success Checklist

- [ ] Created `.env` file in backend/
- [ ] Added `OPENAI_API_KEY` or `GROK_API_KEY`
- [ ] Set `USE_MOCK_AI=false`
- [ ] Started backend (port 8000)
- [ ] Started frontend (port 5173)
- [ ] Uploaded test file
- [ ] Saw analysis results
- [ ] Checked drug interactions
- [ ] Exported as PDF
- [ ] Shared via WhatsApp

## 🎉 You're done!

Your upload & analyze feature is now fully functional with Groq API support! 

**Next:** Upload a real medical file and see the magic happen ✨
