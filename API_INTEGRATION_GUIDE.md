# 🔌 API Integration Guide - Groq & Advanced Features

## 🎯 API Endpoints Reference

### **Upload & Scan File**
```
POST /upload/scan
Content-Type: multipart/form-data

File: <binary file data>
```

**Response:**
```json
{
  "success": true,
  "text": "extracted text from file",
  "confidence": 0.95,
  "filename": "blood-test.pdf",
  "filePath": "/uploads/user_123/uuid.pdf",
  "uploadedAt": "2024-01-15T10:30:00Z"
}
```

---

### **Simplify Medical Report**
```
POST /report/simplify
Content-Type: application/json

{
  "text": "extracted text...",
  "name": "CBC Blood Test"
}
```

**Response:**
```json
{
  "success": true,
  "id": 123,
  "name": "CBC Blood Test",
  "simplified": {
    "summary": "Your blood test shows...",
    "sections": [
      {
        "title": "Blood Cells",
        "emoji": "🩸",
        "items": [
          {
            "term": "Hemoglobin",
            "value": "11.2 g/dL",
            "status": "abnormal",
            "plain": "Oxygen carrier protein is slightly low"
          }
        ]
      }
    ],
    "detected_conditions": ["Mild anemia"],
    "medicines": ["Iron supplement"],
    "recommendations": ["Eat iron-rich foods"],
    "risk_level": "moderate",
    "metrics": {
      "systolic": 120,
      "diastolic": 80,
      "bloodSugar": 95
    }
  },
  "riskLevel": "moderate",
  "createdAt": "2024-01-15T10:30:00Z"
}
```

---

### **Parse Prescription**
```
POST /prescription/parse
Content-Type: application/json

{
  "text": "extracted prescription text...",
  "name": "My Prescription"
}
```

**Response:**
```json
{
  "id": 456,
  "name": "My Prescription",
  "medicines": [
    {
      "name": "Metformin",
      "dosage": "500 mg",
      "frequency": "Twice daily",
      "duration": "90 days"
    }
  ],
  "interactions": [...],
  "safetyScore": 82,
  "createdAt": "2024-01-15T10:30:00Z"
}
```

---

## 🧠 AI Service Architecture

### **Call LLM Function** (`app/services/ai_service.py`)

```python
def call_llm(
    prompt: str,
    system_prompt: str = None,
    json_mode: bool = True,
    user = None
) -> str | None:
    """
    Main LLM routing function.
    
    Priority:
    1. OpenAI (if API key available)
    2. Groq (if API key available)
    3. Returns None if no providers configured
    """
    
    # Step 1: Get API keys from user settings or env
    openai_key = settings.openai_api_key
    grok_key = settings.grok_api_key
    grok_url = settings.grok_api_url
    
    if user and user.ai_settings:
        openai_key = user.ai_settings.get("openaiApiKey", openai_key)
        grok_key = user.ai_settings.get("grokApiKey", grok_key)
        grok_url = user.ai_settings.get("grokApiUrl", grok_url)
    
    # Step 2: Try OpenAI first
    if openai_key:
        try:
            from openai import OpenAI
            client = OpenAI(api_key=openai_key)
            response = client.chat.completions.create(
                model="gpt-4o",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.2
            )
            return response.choices[0].message.content
        except Exception as e:
            print(f"OpenAI failed: {e}")
    
    # Step 3: Fall back to Groq
    if grok_key:
        try:
            response = httpx.post(
                grok_url,
                json={
                    'model': 'grok-1',
                    'messages': [{'role': 'user', 'content': prompt}],
                    'temperature': 0.2
                },
                headers={'Authorization': f'Bearer {grok_key}'},
                timeout=30
            )
            data = response.json()
            return data['choices'][0]['message']['content']
        except Exception as e:
            print(f"Groq failed: {e}")
    
    return None
```

---

## 🔗 Groq API Configuration

### **In `backend/app/config.py`:**

```python
class Settings(BaseSettings):
    # ... other settings ...
    
    # Groq Configuration
    grok_api_key: str = ""
    grok_api_url: str = "https://api.grok.com/v1/chat/completions"
    grok_model: str = "grok-1"
    
    class Config:
        env_file = ".env"
```

### **In `backend/.env`:**

```env
# Groq API (Alternative provider)
GROK_API_KEY=your-actual-groq-api-key
GROK_API_URL=https://api.grok.com/v1/chat/completions
GROK_MODEL=grok-1
```

### **Get Groq API Key:**

1. Visit https://console.groq.com/
2. Sign up or log in
3. Navigate to "API Keys"
4. Click "Create New API Key"
5. Copy the key
6. Paste into `.env` as `GROK_API_KEY`

---

## 🛠️ Adding Custom AI Providers

### **Example: Add Anthropic Claude**

**1. Update config.py:**
```python
class Settings(BaseSettings):
    claude_api_key: str = ""
    claude_model: str = "claude-3-sonnet-20240229"
```

**2. Update .env:**
```env
CLAUDE_API_KEY=sk-ant-...
```

**3. Modify call_llm() in ai_service.py:**
```python
def call_llm(prompt: str, system_prompt: str = None, user = None):
    # ... existing OpenAI and Groq code ...
    
    # Try Anthropic Claude
    if settings.claude_api_key:
        try:
            import anthropic
            client = anthropic.Anthropic(api_key=settings.claude_api_key)
            message = client.messages.create(
                model=settings.claude_model,
                max_tokens=4096,
                messages=[{"role": "user", "content": prompt}]
            )
            return message.content[0].text
        except Exception as e:
            print(f"Claude failed: {e}")
    
    return None
```

---

## 📊 Extend Analysis Details

### **Current Analysis Fields:**

```json
{
  "summary": "friendly summary",
  "sections": [{"title": "...", "items": [...]}],
  "detected_conditions": [],
  "medicines": [],
  "recommendations": [],
  "risk_level": "low|moderate|high",
  "metrics": {}
}
```

### **Add Custom Fields:**

Edit `app/services/ai_service.py` → `simplify_report_ai()`:

```python
def simplify_report_ai(text: str, user = None) -> dict:
    prompt = f"""
    Analyze this medical report and return JSON with:
    {{
      "summary": "...",
      "sections": [...],
      "detected_conditions": [...],
      "medicines": [...],
      "recommendations": [...],
      "risk_level": "...",
      "metrics": {{}},
      
      // YOUR NEW FIELDS:
      "procedures_mentioned": ["colonoscopy", "..."],
      "test_dates": {{"test_name": "2024-01-15"}},
      "doctor_notes": "...",
      "follow_up_schedule": "...",
      "urgent_alerts": []
    }}
    
    Medical report: {text}
    """
    
    # ... rest of function ...
```

---

## 🔐 User-Specific API Keys

### **Schema: User AI Settings**

In `app/models.py`, add to User model:

```python
class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True)
    email = Column(String, unique=True)
    # ... other fields ...
    
    # AI Provider Settings
    ai_settings = Column(JSON, nullable=True)
    # Format: {
    #   "openaiApiKey": "sk-...",
    #   "grokApiKey": "grok-...",
    #   "preferredProvider": "openai|groq"
    # }
```

### **Update Profile Endpoint:**

In `app/routers/profile.py`:

```python
@router.post("/ai-settings")
def update_ai_settings(
    settings: dict,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update user's AI provider settings"""
    user.ai_settings = {
        "openaiApiKey": settings.get("openaiApiKey", ""),
        "grokApiKey": settings.get("grokApiKey", ""),
        "preferredProvider": settings.get("preferredProvider", "openai")
    }
    db.commit()
    return {"success": True, "settings": user.ai_settings}
```

---

## 🚀 Using Custom Providers in Frontend

### **Add Provider Selection:**

`frontend/src/pages/Settings.jsx`:

```jsx
export function AISettingsPanel() {
  const [openaiKey, setOpenaiKey] = useState('')
  const [grokKey, setGrokKey] = useState('')
  
  const handleSave = async () => {
    await apiClient.post('/profile/ai-settings', {
      openaiApiKey: openaiKey,
      grokApiKey: grokKey,
      preferredProvider: openaiKey ? 'openai' : 'groq'
    })
    toast.success('AI settings saved')
  }
  
  return (
    <div>
      <label>OpenAI API Key</label>
      <input
        type="password"
        value={openaiKey}
        onChange={(e) => setOpenaiKey(e.target.value)}
        placeholder="sk-..."
      />
      
      <label>Groq API Key</label>
      <input
        type="password"
        value={grokKey}
        onChange={(e) => setGrokKey(e.target.value)}
        placeholder="grok-..."
      />
      
      <button onClick={handleSave}>Save Settings</button>
    </div>
  )
}
```

---

## 📈 Performance Tips

### **Batch Operations:**
```python
# Analyze multiple files at once
@router.post("/batch")
async def batch_analyze(files: List[UploadFile]):
    # Process all files in parallel
    results = await asyncio.gather(
        *[scan_document(f) for f in files]
    )
```

### **Cache Results:**
```python
# Store AI results to avoid re-processing
@router.get("/report/{report_id}")
def get_cached_report(report_id: int):
    # Return pre-computed analysis from database
    return db.query(MedicalReport).get(report_id).simplified_json
```

### **Rate Limiting:**
```python
from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)

@router.post("/report/simplify")
@limiter.limit("10/minute")
def simplify_report(body: SimplifyRequest):
    # Maximum 10 requests per minute per user
    pass
```

---

## 🧪 Testing API Endpoints

### **Using cURL:**

```bash
# Test upload
curl -X POST http://localhost:8000/upload/scan \
  -F "file=@blood-test.pdf" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Test simplify
curl -X POST http://localhost:8000/report/simplify \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "text": "Hemoglobin: 11.2 LOW...",
    "name": "CBC Test"
  }'
```

### **Using Python:**

```python
import httpx
import json

async def test_upload():
    async with httpx.AsyncClient() as client:
        with open("blood-test.pdf", "rb") as f:
            response = await client.post(
                "http://localhost:8000/upload/scan",
                files={"file": f},
                headers={"Authorization": f"Bearer {token}"}
            )
            print(response.json())
```

---

## ✅ Validation Checklist

- [ ] `OPENAI_API_KEY` or `GROK_API_KEY` set in `.env`
- [ ] Backend running: `python -m uvicorn app.main:app --reload`
- [ ] Frontend running: `npm run dev`
- [ ] Can upload file without errors
- [ ] Analysis returns valid JSON
- [ ] Results display in UI
- [ ] Drug interactions checked
- [ ] Risk level assigned correctly
- [ ] Recommendations generated

---

## 📞 Troubleshooting

**"API key invalid"**
- Verify key format (starts with sk- for OpenAI, grok- for Groq)
- Check key hasn't expired
- Verify it has correct permissions

**"Timeout"**
- Set longer timeout in `httpx.post(..., timeout=60)`
- Check internet connection
- Try Groq if OpenAI is slow

**"JSON parse error"**
- Check LLM response format
- Add response validation before parsing
- Use `parse_json_response()` helper function

---

Done! Your API is fully configured. 🎉
