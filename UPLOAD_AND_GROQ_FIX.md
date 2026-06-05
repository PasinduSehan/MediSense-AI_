# Upload & Analyze - Complete Fix & Groq API Integration Guide

## 🔧 What Was Fixed

### 1. **Upload & Analyze Not Working**
**Problems:**
- File upload wasn't being validated before processing
- Results weren't being displayed after analysis
- No clear error messages when extraction failed
- Missing null checks in data flow

**Solutions Applied:**
✅ Added comprehensive error handling in Dashboard.jsx
✅ Added file validation in backend upload router
✅ Added console logging for debugging
✅ Fixed UploadZone submit function
✅ Added proper result merging and state updates
✅ Better error messages for users

### 2. **Page Going Blank**
**Root Cause:** 
- Results object was not properly initialized before being passed to ResultsPanel
- No loading state feedback during processing

**Solutions:**
✅ Added proper async/await flow with logging
✅ Fixed state management in healthStore
✅ Better loading skeleton display

---

## 📋 Setup Instructions

### **Step 1: Environment Variables (.env)**

Create or update your `.env` file in the `backend/` directory:

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/medisense

# API Keys
OPENAI_API_KEY=sk-...your-openai-key...

# Groq API (Alternative/Backup to OpenAI)
GROK_API_KEY=your-groq-api-key-here
GROK_API_URL=https://api.grok.com/v1/chat/completions
GROK_MODEL=grok-1

# Other Settings
SECRET_KEY=your-secret-key-here
USE_MOCK_AI=false  # Set to true for testing without API keys
CORS_ORIGINS=http://localhost:5173
FRONTEND_URL=http://localhost:5173
REDIS_URL=redis://localhost:6379/0
```

### **Step 2: Get API Keys**

#### **OpenAI (Recommended)**
1. Go to https://platform.openai.com/api-keys
2. Create new secret key
3. Copy and paste into `OPENAI_API_KEY`

#### **Groq (Advanced - Optional)**
1. Visit https://console.groq.com/
2. Sign up for Groq API access
3. Generate API key from dashboard
4. Copy to `GROK_API_KEY`
5. Groq will automatically fallback if OpenAI fails

### **Step 3: Install Dependencies** (if needed)

```bash
cd backend
pip install -r requirements.txt
```

Key libraries:
- `pytesseract` - OCR for images
- `PyPDF2` - PDF text extraction
- `openai` - OpenAI integration
- `httpx` - Groq API calls

### **Step 4: Start Backend**

```bash
cd backend
python -m uvicorn app.main:app --reload
```

Look for startup message with port (usually 8000)

### **Step 5: Start Frontend**

```bash
cd frontend
npm run dev
```

Usually runs on `http://localhost:5173`

---

## 🚀 How to Use Upload & Analyze

### **For Medical Reports:**
1. Navigate to Dashboard
2. Click "Medical Report" upload zone
3. Upload JPG, PNG, or PDF file
4. Click **Analyze** button
5. Wait for processing (may take 10-30 seconds)
6. Results appear in "Your Results" section below

### **For Prescriptions:**
1. Click "Prescription" upload zone
2. Upload prescription image or PDF
3. Click **Analyze** button
4. System extracts medicines and checks interactions
5. View extracted medicines and any warnings

---

## 🔍 How Groq API Integration Works

### **Priority Order:**
1. **OpenAI** (if `OPENAI_API_KEY` is set)
   - Better accuracy
   - Recommended for production
   
2. **Groq** (if `GROK_API_KEY` is set)
   - Faster inference
   - Good fallback option
   - Useful for cost optimization

3. **Mock AI** (if both are empty or `USE_MOCK_AI=true`)
   - Development/testing only
   - Returns dummy data

### **Code Location - Where Groq is Used:**

#### Backend (`app/services/ai_service.py`):
```python
# Lines 17-45: Groq chat function
grok_enabled = bool(settings.grok_api_key and settings.grok_api_url)

def call_grok_chat(prompt: str) -> str | None:
    # Handles Groq API calls

# Lines 48-139: Main LLM router function
def call_llm(prompt: str, ...):
    # Tries OpenAI first, then falls back to Groq
```

#### Frontend (`frontend/src/pages/Dashboard.jsx`):
- Uses `/report/simplify` endpoint
- Endpoint automatically uses best available AI service

---

## ⚙️ Configuration Details

### **Medical Report Analysis**
**Endpoint:** `POST /report/simplify`
**Input:**
```json
{
  "text": "extracted text from file",
  "name": "CBC Blood Test"
}
```

**Output:**
```json
{
  "success": true,
  "id": 123,
  "name": "CBC Blood Test",
  "simplified": {
    "summary": "Your blood test shows...",
    "sections": [...],
    "detected_conditions": ["Anemia"],
    "medicines": ["Iron supplement"],
    "recommendations": [...],
    "risk_level": "moderate",
    "metrics": {...}
  },
  "riskLevel": "moderate",
  "createdAt": "2024-01-15T10:30:00Z"
}
```

### **File Extraction Methods** (in order):
1. **Text Files** (.txt, .md, .csv, .json) - Direct text extraction
2. **Generic Extraction** - UTF-8/Latin-1 decoding attempt
3. **PDF Files** - PyPDF2 library with multi-page support
4. **Images** - Tesseract OCR with contrast enhancement
5. **Fallback** - Mock OCR for testing

---

## 🐛 Debugging & Troubleshooting

### **Check Backend Logs:**
Look for lines starting with `[UPLOAD]`:
```
[UPLOAD] Processing file: blood-test.pdf, size: 245632 bytes
[UPLOAD] PDF extracted: 1250 chars from 2 pages
[UPLOAD] File saved to: /uploads/user_123/abc123.pdf
```

### **Common Issues:**

**"Could not extract text from file"**
- Image is blurry - retake with better lighting
- PDF is scanned image without OCR - use clearer PDF
- File is corrupted - try another file

**"Analysis failed"**
- Check if OpenAI API key is valid
- Check if Groq API key is valid (if using)
- Check backend console for detailed error

**Results page blank**
- Check browser console (F12 → Console tab)
- Verify `/report/simplify` endpoint is working
- Check backend is running on port 8000

### **Test with Mock AI:**
Set `USE_MOCK_AI=true` in `.env` to test without API keys:
```env
USE_MOCK_AI=true
OPENAI_API_KEY=
GROK_API_KEY=
```

---

## 📊 Advanced Features

### **Add Custom AI Processing:**
Edit `/backend/app/services/ai_service.py`:

```python
def my_custom_analysis(text: str) -> dict:
    """Your custom analysis logic"""
    # Process text
    # Return analysis
    pass

# Update simplify_report_ai() to use your function
```

### **Add More Details Extraction:**
Medical report categories in `/backend/app/routers/report.py`:
- CBC (Complete Blood Count)
- Lipid Panel
- Prescription
- Imaging reports
- Custom formats

---

## 🔐 Security Notes

⚠️ **NEVER commit `.env` file to git**
✅ Always use `.env.example` for reference
✅ Rotate API keys periodically
✅ Use environment variables in production
✅ Keep `SECRET_KEY` secure

---

## 📞 Support

**For issues:**
1. Check browser console (F12)
2. Check backend logs
3. Enable `USE_MOCK_AI=true` to test extraction logic
4. Verify API keys are correct
5. Try with mock data first

**Testing with Mock:**
```env
USE_MOCK_AI=true
```
Upload any file → Should show demo analysis data

---

## ✨ Next Steps

1. ✅ Set up API keys (follow Step 2 above)
2. ✅ Test with mock AI first
3. ✅ Upload real medical file
4. ✅ Verify results display
5. ✅ Check interactions detection
6. ✅ Test Groq API if needed

**Done!** Your upload & analyze feature should now work perfectly. 🎉
