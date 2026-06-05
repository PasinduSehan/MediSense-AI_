# 🚀 Getting Started - Upload & Analyze Feature

## ⏱️ Choose Your Path

### ⭐ Path 1: I Want Results NOW (5 minutes)
```
Time investment: 5 minutes
Effort: Minimal
Goal: Get it running
```

**Do this:**
1. Go to `API_KEYS_SETUP_CARD.md`
2. Follow "Step-by-Step Setup"
3. Done! ✅

---

### ⭐⭐ Path 2: I Want to Understand It (25 minutes)
```
Time investment: 25 minutes
Effort: Low-medium
Goal: Understand what changed
```

**Do this:**
1. Read `QUICK_START_UPLOAD_FIX.md`
2. Read `UPLOAD_AND_GROQ_FIX.md` (Setup section only)
3. Test upload feature
4. Done! ✅

---

### ⭐⭐⭐ Path 3: I Want Full Knowledge (90 minutes)
```
Time investment: 90 minutes
Effort: Medium-high
Goal: Be an expert
```

**Do this:**
1. Follow `DOCUMENTATION_INDEX.md` → "Document Reading Order"
2. Read all 6 guides sequentially
3. Understand every detail
4. Done! ✅

---

## 🎯 What You Need

### Required
- OpenAI API key (5 min to get)
- OR Groq API key (optional, as fallback)
- Backend running (Python 3.8+)
- Frontend running (Node.js 16+)

### Optional
- Second AI provider key (for fallback)
- Docker (for production deployment)
- Redis (for caching, optional)

---

## 📋 5-Step Quick Setup

### Step 1: Get API Key (2 min)
```
Visit: https://platform.openai.com/api-keys
Create new key
Copy the key (starts with "sk-")
```

### Step 2: Create .env File (1 min)
```
Location: backend/.env
Add: OPENAI_API_KEY=sk-...your-key...
Save file
```

### Step 3: Start Backend (1 min)
```bash
cd backend
python -m uvicorn app.main:app --reload
```
Look for: "Uvicorn running on http://127.0.0.1:8000"

### Step 4: Start Frontend (1 min)
```bash
cd frontend
npm run dev
```
Look for: "Local: http://localhost:5173"

### Step 5: Test It (1 min)
```
1. Go to http://localhost:5173
2. Click Dashboard
3. Upload any medical image/PDF
4. Click Analyze
5. See results! ✅
```

**Total time: 5 minutes** ⏱️

---

## ✅ Verify It's Working

### Backend Check
```
✅ See: [UPLOAD] Processing file: ...
✅ See: [UPLOAD] File saved to: ...
✅ No red error messages
```

### Frontend Check
```
✅ Upload button responds
✅ File accepted without error
✅ Loading message appears
✅ Results show in "Your Results" section
✅ No blank page
```

### Data Flow Check
```
Upload file
    ↓
[Processing...]
    ↓
[Analysis running...]
    ↓
Results appear
    ↓
✅ SUCCESS
```

---

## 🆘 If It Doesn't Work

### Issue: "API key invalid"
**Solution:**
1. Check key format (starts with "sk-")
2. Verify in OpenAI dashboard it's active
3. Try creating a new key
4. Double-check copied correctly (no extra spaces)

### Issue: "Backend not responding"
**Solution:**
1. Check backend is running (`python -m uvicorn...`)
2. Check port 8000 is open
3. Look for error messages in backend terminal
4. Try: `curl http://localhost:8000/docs`

### Issue: "Frontend shows blank page"
**Solution:**
1. Check browser console (F12)
2. Check Network tab for failed requests
3. Verify backend is running
4. Clear browser cache
5. Try: `npm run dev` again

### Issue: "Upload not working"
**Solution:**
1. Try smaller file first
2. Try different file format (JPG vs PDF)
3. Check backend logs for `[UPLOAD]` tags
4. Verify USE_MOCK_AI=false in .env

### Issue: "Still doesn't work"
**Solution:**
1. Enable mock mode: `USE_MOCK_AI=true`
2. If mock works: API key issue
3. If mock fails: Installation issue
4. Read: `UPLOAD_AND_GROQ_FIX.md` (Troubleshooting)

---

## 📚 Documentation Files (Ordered by Priority)

### Tier 1: Must Read First
| File | Purpose | Time |
|------|---------|------|
| 📄 **API_KEYS_SETUP_CARD.md** | Get running NOW | 5 min |
| 📄 **DOCUMENTATION_INDEX.md** | Navigation guide | 5 min |

### Tier 2: Should Read for Setup
| File | Purpose | Time |
|------|---------|------|
| 📄 **QUICK_START_UPLOAD_FIX.md** | Understand changes | 10 min |
| 📄 **UPLOAD_AND_GROQ_FIX.md** | Complete setup | 20 min |

### Tier 3: Advanced/Reference
| File | Purpose | Time |
|------|---------|------|
| 📄 **API_INTEGRATION_GUIDE.md** | Custom providers | 30 min |
| 📄 **BEFORE_AFTER_COMPARISON.md** | See improvements | 15 min |
| 📄 **UPLOAD_FIXES_SUMMARY.md** | Executive summary | 10 min |
| 📄 **FINAL_SUMMARY.md** | Project overview | 10 min |

---

## 🎓 Learning Path

### Beginner (Get it working)
```
1. API_KEYS_SETUP_CARD.md → Setup section
2. Start backend & frontend
3. Upload test file
4. Done! ✅
```
Time: 5 minutes

### Intermediate (Understand it)
```
1. Read: QUICK_START_UPLOAD_FIX.md
2. Read: UPLOAD_AND_GROQ_FIX.md → Overview
3. Read: DOCUMENTATION_INDEX.md
4. Understand architecture
5. Done! ✅
```
Time: 30 minutes

### Advanced (Master it)
```
1. Read: All 6 guides (in order from DOCUMENTATION_INDEX.md)
2. Review: API_INTEGRATION_GUIDE.md
3. Review: Code files (upload.py, Dashboard.jsx)
4. Understand: Complete system
5. Done! ✅
```
Time: 2 hours

---

## 🚦 Status Indicators

### Green ✅ (Everything working)
- Upload button works
- File accepted
- Results display immediately
- No errors in console
- Backend shows `[UPLOAD]` logs

### Yellow ⚠️ (Needs attention)
- Upload works sometimes
- Results take long time
- Some errors in console
- Check backend logs

### Red 🔴 (Not working)
- Upload fails
- Blank page
- Multiple errors
- Check troubleshooting guide

---

## 💡 Pro Tips

### Tip 1: Start with Mock Mode
```env
USE_MOCK_AI=true
```
- Test without API keys
- See demo results
- Understand the flow

### Tip 2: Check Backend Logs
Look for `[UPLOAD]` tags
```
[UPLOAD] Processing file: report.pdf, size: 245632
[UPLOAD] PDF extracted: 1250 chars
[UPLOAD] File saved to: /uploads/user_123/abc123.pdf
```

### Tip 3: Test Fallback
1. Set `OPENAI_API_KEY=sk-...`
2. Upload file (uses OpenAI)
3. Remove OpenAI key
4. Upload file (uses Groq)
5. Both should work!

### Tip 4: Monitor API Costs
- Check OpenAI dashboard for usage
- Set spending limits
- Track cost per upload

---

## 🎯 Success Criteria

You'll know it's working when:

- ✅ Can upload file without errors
- ✅ "Analyzing..." message appears
- ✅ Results display in "Your Results" panel
- ✅ Can click tabs (Report, Prescription, Interactions)
- ✅ Drug interactions highlighted (if any)
- ✅ Can export as PDF
- ✅ Can share via WhatsApp
- ✅ Backend console shows `[UPLOAD]` logs

---

## 🔒 Security Checklist

- [ ] `.env` file is in `.gitignore` (never commit)
- [ ] API key is kept private
- [ ] Using environment variables (not hardcoded)
- [ ] Different keys for dev/prod
- [ ] Rotating keys periodically

---

## 📞 Getting Help

**Problem:** Can't find API key
→ Read: `API_KEYS_SETUP_CARD.md`

**Problem:** Upload not working
→ Read: `UPLOAD_AND_GROQ_FIX.md` (Troubleshooting section)

**Problem:** Don't understand flow
→ Read: `QUICK_START_UPLOAD_FIX.md` (How It Works section)

**Problem:** Want to customize
→ Read: `API_INTEGRATION_GUIDE.md`

**Problem:** Everything else
→ Read: `DOCUMENTATION_INDEX.md` (use navigation guide)

---

## 🎊 Ready?

Pick your path above and start! 🚀

**Path 1** (5 min) → Get it running
**Path 2** (25 min) → Understand it
**Path 3** (90 min) → Master it

Choose one and follow the links. You'll have upload & analyze working in no time! ✨

---

**Questions?** Check the appropriate guide above.
**Still stuck?** Enable mock mode and read `UPLOAD_AND_GROQ_FIX.md`.

**Let's go! 🚀**
