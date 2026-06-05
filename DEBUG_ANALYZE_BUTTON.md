# 🔧 Debug Guide - Analyze Button Not Working

## ❌ Problem

Analyze button shows error 422 (Unprocessable Entity) when uploading files.

---

## 🔍 Root Cause Analysis

The 422 error means the request body is malformed. This usually happens because:

1. **FormData Content-Type Header Issue** - Axios was forcing `application/json` on file uploads
2. **Backend Not Running** - Connection refused error
3. **Authentication Token Missing** - User not logged in
4. **No File Selected** - File object is empty

---

## ✅ Quick Fixes (Do These First)

### Step 1: Verify Backend is Running
```
Check terminal running backend:
✅ Should see: "Uvicorn running on http://127.0.0.1:8000"
✅ Should see: [UPLOAD] logs when uploading

If NOT running:
cd backend
python -m uvicorn app.main:app --reload
```

### Step 2: Check Frontend API Connection
```
In browser console (F12):
console.log(import.meta.env.VITE_API_URL)
Should show: "http://localhost:8000" or similar

If blank or wrong:
Check frontend/.env file
Should have: VITE_API_URL=http://localhost:8000
```

### Step 3: Verify You're Logged In
```
In browser console:
→ Application tab
→ Local Storage
→ Check for "auth-storage" key
→ Should show access_token

If NO token:
Log in again on http://localhost:5173
```

### Step 4: Test with Mock Mode
```
Edit backend/.env:
USE_MOCK_AI=true

Restart backend:
python -m uvicorn app.main:app --reload

Try upload again - should work without API keys
```

---

## 🐛 Debugging Steps

### Check Backend Logs

When you click Analyze, look for this in backend terminal:
```
[UPLOAD] ========== UPLOAD REQUEST START ==========
[UPLOAD] User: your@email.com
[UPLOAD] File: filename.jpg
[UPLOAD] Content-Type: image/jpeg
[UPLOAD] File read successfully: 245632 bytes
[UPLOAD] Processing file: filename.jpg, size: 245632 bytes
```

**If you see this:**
✅ Backend is receiving file
✅ Move to next section

**If you DON'T see this:**
❌ File not reaching backend
❌ Check:
   - Is backend running?
   - Did you select a file?
   - Is token in localStorage?

### Check Browser Network Tab

1. Open F12 (DevTools)
2. Go to "Network" tab
3. Click Analyze
4. Look for request to "upload/scan"
5. Check:
   - **Method:** Should be POST
   - **Status:** Should be 200 or 422
   - **Headers:** Should have Authorization header
   - **Payload:** Should be FormData with file

**If status is 422:**
- Click on the request
- Go to "Response" tab
- Read error message
- This tells you what's wrong

### Check Console for JavaScript Errors

1. Open F12 (DevTools)
2. Go to "Console" tab
3. Look for any red errors
4. Common errors:
   - "Cannot read property 'file' of undefined" → File not selected
   - "401 Unauthorized" → Not logged in
   - "502 Bad Gateway" → Backend crashed

---

## 🔧 Common Issues & Solutions

### Issue 1: 422 Unprocessable Entity

**Cause:** Form data not being sent correctly

**Solution:**
```javascript
// FIXED: axios.js now handles this automatically
// Make sure you have the updated axios.js from this session
```

**Verify:**
- Check `frontend/src/services/axios.js`
- Should have this code:
```javascript
if (config.data instanceof FormData) {
  delete config.headers['Content-Type']
}
```

---

### Issue 2: 401 Unauthorized

**Cause:** Not logged in or token expired

**Solution:**
1. Log out: Click logout in UI
2. Log back in with any email + password
3. Try upload again

**Verify:**
- Browser Console
- Application → Local Storage
- Should see "auth-storage" with token

---

### Issue 3: Connection Refused

**Cause:** Backend not running on expected port

**Solution:**
1. Check terminal 1 (backend)
2. Should see: `Uvicorn running on http://127.0.0.1:8000`
3. If not running:
```bash
cd backend
python -m uvicorn app.main:app --reload
```

**Verify:**
Visit: http://localhost:8000/docs (should open Swagger UI)

---

### Issue 4: File Not Uploading

**Cause:** File input not capturing file

**Solution:**
1. Open UploadZone component
2. Check file selection works
3. Try drag & drop first
4. Then try "Browse" button

**Test:**
- Upload small text file first (easier)
- Not a large image (might be slow)

---

## 📊 Step-by-Step Debugging

### 1. Terminal 1: Check Backend
```bash
cd backend
python -m uvicorn app.main:app --reload
# Should show: Uvicorn running on http://127.0.0.1:8000
```

### 2. Terminal 2: Check Frontend
```bash
cd frontend
npm run dev
# Should show: Local: http://localhost:5173
```

### 3. Browser: Check Connection
```
Open: http://localhost:8000/docs
Should see: Swagger API documentation
```

### 4. Browser: Try Upload
```
1. Go to http://localhost:5173
2. Click Dashboard
3. Look for upload zones
4. Select small .txt file
5. Click Analyze
6. Watch backend terminal for [UPLOAD] logs
```

### 5. Check Output
**Success:**
```
[UPLOAD] ========== UPLOAD REQUEST START ==========
[UPLOAD] User: user@example.com
[UPLOAD] File: test.txt
[UPLOAD] SUCCESS: Extracted 500 chars, confidence: 0.98
```

**Failure:**
```
[UPLOAD] ERROR: Empty file
```

---

## 🆘 Still Not Working?

### Checklist:
- [ ] Backend running on port 8000?
- [ ] Frontend running on port 5173?
- [ ] Using `http://` (not https)?
- [ ] Logged in with valid account?
- [ ] File is readable (not corrupted)?
- [ ] File size < 25MB?
- [ ] No errors in browser console?
- [ ] No errors in backend terminal?

### If still failing:

1. **Enable Mock Mode:**
```env
USE_MOCK_AI=true
```
Upload should work with demo data

2. **Check Backend Logs:**
Look for ANY error messages
- File read errors
- Database errors
- Token validation errors

3. **Test with cURL:**
```bash
curl -X POST http://localhost:8000/upload/scan \
  -F "file=@test.txt" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

4. **Check API Documentation:**
Visit: http://localhost:8000/docs
- Try upload endpoint directly
- See actual error response

---

## 🎯 Success Indicators

You'll know it's working when:

✅ Select file → No errors  
✅ Click Analyze → Shows loading spinner  
✅ Backend terminal shows `[UPLOAD]` logs  
✅ Results appear in "Your Results" section  
✅ No red errors in browser console  
✅ Network tab shows 200 status  

---

## 📝 Test Plan

### Test 1: Mock Mode (No API needed)
```
1. Set USE_MOCK_AI=true
2. Upload ANY file
3. Should show demo analysis
4. ✅ If works → File upload is fine
5. ❌ If fails → Check backend connection
```

### Test 2: With Mock + Small File
```
1. Create test.txt with medical text
2. Upload test.txt
3. Should extract and show analysis
4. ✅ If works → OCR/extraction working
```

### Test 3: With API Key
```
1. Add OPENAI_API_KEY to .env
2. Set USE_MOCK_AI=false
3. Upload real medical PDF
4. Should show real analysis
5. ✅ If works → Full system working
```

---

## 🎉 When Fixed

Once working, you should see:
- File upload accepts files
- Analyze button starts processing
- Results panel appears with analysis
- No blank pages
- Drug interactions show warnings
- Can export to PDF
- Can share via WhatsApp

---

## 📞 Need More Help?

1. **Check the logs carefully**
   - Backend logs with `[UPLOAD]` tag
   - Browser console errors
   - Network tab details

2. **Try mock mode**
   - Use `USE_MOCK_AI=true` to eliminate API complexity
   - If mock works → Issue is with API keys or network

3. **Restart everything**
   - Stop backend: Ctrl+C
   - Stop frontend: Ctrl+C
   - Start backend again
   - Start frontend again
   - Try upload

4. **Check documentation**
   - Review `UPLOAD_AND_GROQ_FIX.md`
   - Follow troubleshooting section
   - Check all prerequisites

---

**When you upload, watch the backend terminal. The `[UPLOAD]` logs will tell you exactly what's happening!**
