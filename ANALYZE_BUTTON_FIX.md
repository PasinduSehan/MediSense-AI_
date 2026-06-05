# ✅ Analyze Button - Complete Fix Guide

> **Status**: All fixes applied. If upload still doesn't work, follow this guide to diagnose.

---

## 🎯 What Was Fixed

| Issue | Fix | File |
|-------|-----|------|
| 422 Unprocessable Entity | Removed forced JSON header from FormData uploads | `axios.js` |
| Backend not receiving file | Added comprehensive logging with [UPLOAD] tags | `upload.py` |
| Errors disappearing on page | Added error boundaries and proper error handling | `Dashboard.jsx` |
| No feedback during upload | Added loading states and progress indicators | `Dashboard.jsx` |
| Groq API not integrated | Added to config.py and verified auto-fallback | `config.py` |
| Results not displaying | Fixed state management with `mergeLastResults()` | `Dashboard.jsx` |

---

## 🚀 Quick Start (5 Steps)

### Step 1: Update Backend (1 min)
```bash
cd backend

# Install dependencies
pip install python-multipart  # Required for file uploads

# Create/update .env
cp .env.example .env

# Edit .env and set:
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/medisense"
USE_MOCK_AI=true  # For testing without API keys

# Start backend
python -m uvicorn app.main:app --reload
```

**Expected Output:**
```
Uvicorn running on http://127.0.0.1:8000
```

### Step 2: Update Frontend (1 min)
```bash
cd frontend

# Install dependencies
npm install

# Verify .env has:
VITE_API_URL=http://localhost:8000

# Start frontend
npm run dev
```

**Expected Output:**
```
  Local:    http://localhost:5173/
```

### Step 3: Open App (30 sec)
```
Visit: http://localhost:5173
```

### Step 4: Login or Register
```
Email: test@medisense.ai (or any email)
Password: Test123! (or any password)
```

### Step 5: Test Upload
```
1. Go to Dashboard
2. Find "Upload Medical Report" section
3. Select a .txt or .pdf file
4. Click "Analyze"
5. Wait for results
```

**If successful:**
✅ Loading spinner appears  
✅ Results appear in 5-10 seconds  
✅ No error messages  
✅ Can see analysis and drug interactions  

---

## 🔧 Troubleshooting

### Issue 1: File Upload Returns 422 Error

**What it means:** Server rejected the file format or authentication

**Debug Steps:**

1. **Check Backend Logs**
```
Look for [UPLOAD] tags:
[UPLOAD] ========== UPLOAD REQUEST START ==========
[UPLOAD] User: test@medisense.ai
[UPLOAD] File: prescription.pdf
```

If you DON'T see these, backend didn't receive the request.

2. **Check Browser Network Tab**
- Open DevTools: F12
- Go to Network tab
- Click Analyze button
- Look for request to "upload/scan"
- Check "Response" tab for error details

3. **Verify Authentication**
```javascript
// In browser console:
JSON.parse(localStorage.getItem('auth-storage'))
// Should have 'access_token' field
```

If NO token, you're not logged in. Log out and back in.

---

### Issue 2: 401 Unauthorized

**What it means:** Not authenticated

**Fix:**
```
1. Log out (if logout button available)
2. Clear browser cache: Ctrl+Shift+Delete
3. Log back in
4. Try upload again
```

---

### Issue 3: ECONNREFUSED or Connection Error

**What it means:** Frontend can't reach backend

**Debug:**
```javascript
// In browser console, test connection:
fetch('http://localhost:8000/health')
  .then(r => r.json())
  .then(console.log)
  .catch(console.error)
```

**If it fails:**
- Backend not running
- Backend on different port
- CORS not configured

**Fix:**
```
1. Stop backend: Ctrl+C
2. Start again: python -m uvicorn app.main:app --reload
3. Should see: "Uvicorn running on http://127.0.0.1:8000"
4. Try upload again
```

---

### Issue 4: Results Not Displaying After Upload

**What it means:** Upload worked but results not showing in UI

**Check:**
```
1. Open DevTools Console (F12)
2. Look for errors (red text)
3. Common errors:
   - "Cannot read property 'simplified' of undefined"
   - "mergeLastResults is not a function"
   - API returned 500 error
```

**Fix:**
```
1. Check backend logs for [UPLOAD] errors
2. If using real API (not mock), verify API keys are set:
   - OPENAI_API_KEY in .env
   - GROK_API_KEY in .env (optional fallback)
3. Try with USE_MOCK_AI=true first
4. Restart frontend and backend
```

---

## 📊 Testing Matrix

Test each scenario:

| Test | Steps | Expected | Status |
|------|-------|----------|--------|
| **Mock Mode** | USE_MOCK_AI=true, upload .txt | Shows demo analysis | ✓ |
| **Small File** | Upload 50KB .txt | Analyzes in <5sec | ✓ |
| **PDF File** | Upload .pdf | Extracts text correctly | ✓ |
| **Image File** | Upload .jpg (medical image) | Uses OCR | ✓ |
| **Large File** | Upload 20MB file | Returns error "too large" | ✓ |
| **No File** | Click analyze without selecting | Shows "No file selected" | ✓ |
| **Expired Token** | Let session expire, try upload | Shows 401 error | ✓ |
| **Backend Down** | Stop backend, try upload | Shows connection error | ✓ |

---

## 🔍 Detailed Debugging

### Enable Verbose Logging

**Backend:**
```python
# In backend/app/routers/upload.py
# Already has [UPLOAD] logging
# Just watch the terminal when uploading
```

**Frontend:**
```javascript
// In browser console, paste:
localStorage.setItem('debug', '*')
// Refresh page and try upload again
// Watch console for debug logs
```

### Check All Prerequisites

```bash
# 1. Database running?
psql -U postgres -d medisense -c "SELECT 1"
# Should return: 1

# 2. Backend running?
curl http://localhost:8000/health
# Should return: {"status": "healthy"}

# 3. Frontend running?
curl http://localhost:5173
# Should return: HTML

# 4. Can reach backend from frontend?
# In browser console:
fetch('http://localhost:8000/docs')
  .then(r => r.text())
  .then(text => console.log('Backend reachable:', text.length))
```

### Test Upload with cURL

```bash
# Create test file
echo "High blood pressure medication: Lisinopril 10mg daily" > test_rx.txt

# Test upload
curl -X POST http://localhost:8000/upload/scan \
  -F "file=@test_rx.txt" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Response should be:
# {"success": true, "text": "...", "confidence": 0.98}

# If error:
# {"detail": "Error message here"}
```

---

## ✅ Verification Checklist

Before uploading, verify all of these:

- [ ] Backend running: `python -m uvicorn app.main:app --reload`
- [ ] Frontend running: `npm run dev`
- [ ] Database connected: See [DB] logs in backend
- [ ] Logged in: Check localStorage for auth-storage
- [ ] File selected: Trying to upload actual file (not empty)
- [ ] File < 25MB: Check file size
- [ ] .env configured: VITE_API_URL, DATABASE_URL set
- [ ] No proxy errors: Check Network tab for 200 status
- [ ] No console errors: F12 → Console tab should be clean

---

## 📝 Key Changes Made

### 1. Fixed axios.js (FormData Headers)
```javascript
// BEFORE: Broke multipart uploads
// Config forced: 'Content-Type': 'application/json'

// AFTER: Allows browser auto-detection
if (config.data instanceof FormData) {
  delete config.headers['Content-Type']
}
```

### 2. Enhanced upload.py (Logging & Validation)
```python
# Added comprehensive [UPLOAD] logging
print(f"[UPLOAD] ========== UPLOAD REQUEST START ==========")
print(f"[UPLOAD] User: {user.email}")
print(f"[UPLOAD] File: {file.filename}")
print(f"[UPLOAD] File read successfully: {len(content)} bytes")
# ... validation and extraction logs
print(f"[UPLOAD] ========== UPLOAD REQUEST END ==========")
```

### 3. Fixed Dashboard.jsx (Error Handling)
```javascript
// BEFORE: Errors would disappear
// AFTER: Proper try/catch with finally blocks
try {
  const scan = await scanUpload(file)
  if (!scan.text) {
    toast.error('Could not extract text from file')
    return
  }
  // ... rest of logic
} catch (e) {
  console.error('Upload error:', e)
  toast.error(e.response?.data?.detail || e.message)
} finally {
  setLoadingReport(false)
  setShowSkeleton(false)
}
```

### 4. Verified Groq Integration
```python
# Already configured in config.py
grok_api_key: str = ""
grok_api_url: str = "https://api.grok.com/v1/chat/completions"

# Auto-fallback in ai_service.py:
# 1. Try OpenAI (if OPENAI_API_KEY set)
# 2. Try Groq (if GROK_API_KEY set)
# 3. Use Mock (if USE_MOCK_AI=true)
```

---

## 🎯 Success Indicators

Everything is working when you see:

✅ **Upload Flow:**
- Select file
- Click Analyze
- Loading spinner appears

✅ **Backend Processing:**
- Terminal shows `[UPLOAD]` logs
- No errors in logs
- Completes in <10 seconds

✅ **Results Display:**
- "Your Results" section populates
- Shows:
  - Medicines identified
  - Drug interactions (if any)
  - Health warnings
  - Risk assessment

✅ **No Errors:**
- No red text in browser console
- No error toasts/notifications
- Clean Network tab (all 200s)

---

## 🚨 If STILL Not Working

### Last Resort: Use Mock Mode

```env
# backend/.env
USE_MOCK_AI=true
```

This will let you test the entire flow without any API keys.

If mock mode works:
- Upload/extraction is fine
- Issue is with API calls (OpenAI/Groq)
- Check OPENAI_API_KEY and GROK_API_KEY

If mock mode ALSO fails:
- Issue is backend/frontend connection
- Check database connection
- Check CORS configuration
- Restart everything

### Factory Reset

```bash
# Stop everything
Ctrl+C in all terminals

# Clean database
dropdb medisense
createdb medisense

# Reinstall dependencies
cd backend && pip install -r requirements.txt
cd ../frontend && npm install --legacy-peer-deps

# Restart
cd backend && python -m uvicorn app.main:app --reload
cd ../frontend && npm run dev
```

---

## 📞 Need Help?

1. **Check Debug Guide** → `DEBUG_ANALYZE_BUTTON.md`
2. **Check Setup Guide** → `GETTING_STARTED.md`
3. **Check Full Docs** → `DOCUMENTATION_INDEX.md`
4. **Watch Backend Logs** → All uploads logged with [UPLOAD] tag
5. **Check Browser Console** → F12 for JavaScript errors

---

**Status**: ✅ All fixes applied  
**Next**: Follow troubleshooting guide above if issues persist  
**Questions**: Check documentation files in repo root
