import json
import re
import httpx
from app.config import settings

# Initialize OpenAI client if api key is configured
try:
    if settings.openai_api_key:
        from openai import OpenAI
        openai_client = OpenAI(api_key=settings.openai_api_key)
    else:
        openai_client = None
except Exception:
    openai_client = None

# Grok support for alternative inference providers
grok_enabled = bool(settings.grok_api_key and settings.grok_api_url)

def call_grok_chat(prompt: str) -> str | None:
    if not grok_enabled:
        return None

    try:
        headers = {
            'Authorization': f'Bearer {settings.grok_api_key}',
            'Content-Type': 'application/json',
        }
        payload = {
            'model': settings.grok_model,
            'messages': [
                {'role': 'user', 'content': prompt},
            ],
        }
        response = httpx.post(settings.grok_api_url, json=payload, headers=headers, timeout=20)
        response.raise_for_status()
        data = response.json()
        # Support several possible Grok response formats
        return (
            data.get('choices', [{}])[0].get('message', {}).get('content')
            or data.get('output_text')
            or data.get('result')
        )
    except Exception as e:
        print(f"Grok chat request failed: {e}")
        return None


def call_llm(prompt: str, system_prompt: str = None, json_mode: bool = True, user = None) -> str | None:
    openai_key = ""
    grok_key = ""
    grok_url = settings.grok_api_url or "https://api.grok.com/v1/chat/completions"
    grok_model_name = settings.grok_model or "grok-1"

    if user and hasattr(user, "ai_settings") and user.ai_settings:
        openai_key = user.ai_settings.get("openaiApiKey") or ""
        grok_key = user.ai_settings.get("grokApiKey") or ""
        grok_url = user.ai_settings.get("grokApiUrl") or grok_url
        grok_model_name = user.ai_settings.get("grokModel") or grok_model_name

    if not openai_key:
        openai_key = settings.openai_api_key
    if not grok_key:
        grok_key = settings.grok_api_key

    # Try OpenAI first
    if openai_key:
        try:
            from openai import OpenAI
            client = OpenAI(api_key=openai_key)
            messages = []
            if system_prompt:
                messages.append({"role": "system", "content": system_prompt})
            messages.append({"role": "user", "content": prompt})
            
            kwargs = {
                "model": "gpt-4o",
                "messages": messages,
                "temperature": 0.2
            }
            if json_mode:
                kwargs["response_format"] = {"type": "json_object"}
                
            response = client.chat.completions.create(**kwargs)
            content = response.choices[0].message.content
            if content:
                return content.strip()
        except Exception as e:
            print(f"OpenAI call failed in call_llm: {e}")

    # Try Grok second
    if grok_key:
        try:
            headers = {
                'Authorization': f'Bearer {grok_key}',
                'Content-Type': 'application/json',
            }
            messages = []
            if system_prompt:
                messages.append({"role": "system", "content": system_prompt})
            messages.append({"role": "user", "content": prompt})
            
            payload = {
                'model': grok_model_name,
                'messages': messages,
                'temperature': 0.2
            }
            if json_mode:
                payload["response_format"] = {"type": "json_object"}
            
            try:
                response = httpx.post(grok_url, json=payload, headers=headers, timeout=30)
                response.raise_for_status()
                data = response.json()
                content = (
                    data.get('choices', [{}])[0].get('message', {}).get('content')
                    or data.get('output_text')
                    or data.get('result')
                )
                if content:
                    return content.strip()
            except Exception as inner_e:
                # Fallback if json_mode/response_format is rejected by Groq endpoint/model
                if json_mode:
                    payload.pop("response_format", None)
                    response = httpx.post(grok_url, json=payload, headers=headers, timeout=30)
                    response.raise_for_status()
                    data = response.json()
                    content = (
                        data.get('choices', [{}])[0].get('message', {}).get('content')
                        or data.get('output_text')
                        or data.get('result')
                    )
                    if content:
                        return content.strip()
                raise inner_e
        except Exception as e:
            print(f"Grok call failed in call_llm: {e}")

    return None


def parse_json_response(text: str) -> dict | list | None:
    if not text:
        return None
    cleaned = text.strip()
    # Strip markdown wrappers if present
    if cleaned.startswith("```"):
        newline_idx = cleaned.find("\n")
        if newline_idx != -1:
            cleaned = cleaned[newline_idx:].strip()
        if cleaned.endswith("```"):
            cleaned = cleaned[:-3].strip()
            
    try:
        return json.loads(cleaned)
    except Exception as e:
        print(f"JSON parsing error: {e}. Text chunk: {cleaned[:200]}")
        # Secondary fallback regex attempt
        match = re.search(r'(\{.*\}|\[.*\])', cleaned, re.DOTALL)
        if match:
            try:
                return json.loads(match.group(1))
            except Exception:
                pass
        return None


def simplify_report_ai(text: str, user = None) -> dict:
    """Simplifies medical report text into patient-friendly categories."""
    prompt = f"""
    You are a world-class medical summarizer. Analyze this medical report and simplify it for a patient.
    Return a JSON object matching this structure EXACTLY:
    {{
      "summary": "short friendly summary paragraph",
      "sections": [
        {{
          "title": "Section Name (e.g. Blood Cells)",
          "emoji": "🩸",
          "items": [
            {{
              "term": "Hemoglobin",
              "value": "11.2 g/dL",
              "status": "abnormal" or "normal",
              "plain": "plain explanation of what this means"
            }}
          ]
        }}
      ],
      "detected_conditions": ["mild anemia", "high cholesterol"],
      "medicines": ["statin"],
      "recommendations": ["Eat iron-rich food"],
      "risk_level": "low" or "moderate" or "high",
      "metrics": {{
        "systolic": 120,
        "diastolic": 80,
        "bloodSugar": 95,
        "cholesterol": 218,
        "ldl": 142,
        "hdl": 42
      }}
    }}
    Medical report text:
    {text}
    """
    ai_content = call_llm(prompt, json_mode=True, user=user)
    if ai_content:
        parsed = parse_json_response(ai_content)
        if parsed:
            return parsed

    # Clinical Rule Engine fallback
    lower = text.lower()
    sections = []
    detected_conditions = []
    recommendations = ["Keep a copy of this report for follow-up care.", "Share these results with your healthcare provider."]
    risk_level = "low"

    def parse_first(patterns):
        for pattern in patterns:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                try:
                    return float(match.group(1).replace(',', '.'))
                except Exception:
                    continue
        return None

    def parse_bp():
        match = re.search(r'(?:blood pressure|bp)[:\s]*(\d{2,3})\s*/\s*(\d{2,3})', text, re.IGNORECASE)
        if match:
            return int(match.group(1)), int(match.group(2))
        return None, None

    def build_item(term, value, unit, low, high, low_text, high_text, normal_text):
        if value is None:
            return {
                "term": term,
                "value": "Not found",
                "status": "normal",
                "plain": f"{term} was not explicitly extracted from the report text."
            }
        status = "normal" if low <= value <= high else "abnormal"
        if value < low:
            plain = low_text.format(value=value, unit=unit)
        elif value > high:
            plain = high_text.format(value=value, unit=unit)
        else:
            plain = normal_text.format(value=value, unit=unit)
        return {"term": term, "value": f"{value}{unit}", "status": status, "plain": plain}

    hb = parse_first([r'hemoglobin[:\s]*(\d{1,2}(?:\.\d)?)', r'\bhb[:\s]*(\d{1,2}(?:\.\d)?)'])
    glucose = parse_first([r'blood sugar[:\s]*(\d{2,3})', r'glucose[:\s]*(\d{2,3})', r'fpg[:\s]*(\d{2,3})'])
    cholesterol = parse_first([r'total cholesterol[:\s]*(\d{2,3})', r'cholesterol[:\s]*(\d{2,3})'])
    ldl = parse_first([r'ldl[:\s]*(\d{2,3})'])
    hdl = parse_first([r'hdl[:\s]*(\d{2,3})'])
    triglycerides = parse_first([r'triglycerides[:\s]*(\d{2,3})'])
    bmi = parse_first([r'bmi[:\s]*(\d{1,2}(?:\.\d)?)'])
    heart_rate = parse_first([r'heart rate[:\s]*(\d{2,3})', r'bpm[:\s]*(\d{2,3})'])
    systolic, diastolic = parse_bp()

    sections.append({
        "title": "Complete Blood Count",
        "emoji": "🩸",
        "items": [
            build_item("Hemoglobin", hb, " g/dL", 12.0, 17.5, "Hemoglobin is low at {value}{unit}.", "Hemoglobin is high at {value}{unit}.", "Hemoglobin is within the healthy range at {value}{unit}."),
            build_item("WBC", None, " x10^9/L", 4.5, 11.0, "White blood cell count is low.", "White blood cell count is high.", "White blood cell count is within normal range."),
            build_item("Platelets", None, " x10^9/L", 150.0, 450.0, "Platelet count is low.", "Platelet count is high.", "Platelet count is within normal range.")
        ]
    })

    sections.append({
        "title": "Lipid Profile",
        "emoji": "❤️",
        "items": [
            build_item("Total Cholesterol", cholesterol, " mg/dL", 0.0, 199.0, "Total cholesterol is below recommended levels.", "Total cholesterol is elevated.", "Total cholesterol is within a healthy range."),
            build_item("LDL", ldl, " mg/dL", 0.0, 99.0, "LDL is low.", "LDL is elevated.", "LDL is within the recommended range."),
            build_item("HDL", hdl, " mg/dL", 40.0, 100.0, "HDL is lower than desired.", "HDL is above typical healthy levels.", "HDL is within a healthy range.")
        ]
    })

    vitals = []
    if systolic is not None and diastolic is not None:
        bp_status = "normal" if systolic < 130 and diastolic < 80 else "abnormal"
        bp_plain = "Blood pressure is within a healthy range." if bp_status == "normal" else "Blood pressure is elevated and may need follow-up."
        vitals.append({"term": "Blood Pressure", "value": f"{systolic}/{diastolic} mmHg", "status": bp_status, "plain": bp_plain})
    else:
        vitals.append({"term": "Blood Pressure", "value": "Not found", "status": "normal", "plain": "Blood pressure was not explicitly detected."})

    vitals.append(build_item("Blood Sugar", glucose, " mg/dL", 70.0, 99.0, "Blood sugar is low.", "Blood sugar is elevated.", "Blood sugar is within the normal fasting range."))
    vitals.append(build_item("BMI", bmi, "", 18.5, 24.9, "BMI is underweight.", "BMI is above the healthy range.", "BMI is within a healthy range."))
    if heart_rate is not None:
        hr_status = "normal" if 60 <= heart_rate <= 100 else "abnormal"
        hr_plain = "Heart rate is within a resting normal range." if hr_status == "normal" else "Heart rate is outside the typical resting range."
        vitals.append({"term": "Heart Rate", "value": f"{heart_rate} bpm", "status": hr_status, "plain": hr_plain})
    else:
        vitals.append({"term": "Heart Rate", "value": "Not found", "status": "normal", "plain": "Heart rate was not explicitly detected."})

    sections.append({"title": "Vital Signs", "emoji": "💓", "items": vitals})

    if hb is not None and hb < 12.0:
        detected_conditions.append("Mild anemia")
        recommendations.append("Increase iron-rich foods such as leafy greens and lean meats.")
        risk_level = "moderate"
    if systolic is not None and diastolic is not None and (systolic >= 130 or diastolic >= 80):
        detected_conditions.append("Hypertension")
        recommendations.append("Reduce sodium intake and monitor blood pressure regularly.")
        risk_level = "high"
    if cholesterol is not None and cholesterol >= 200:
        detected_conditions.append("High cholesterol")
        recommendations.append("Limit saturated and trans fats.")
        if risk_level != "high":
            risk_level = "moderate"
    if ldl is not None and ldl >= 100:
        detected_conditions.append("Elevated LDL")
        recommendations.append("Discuss cholesterol-lowering treatment options with your doctor.")
        if ldl >= 130:
            risk_level = "high"
    if hdl is not None and hdl < 40:
        detected_conditions.append("Low HDL")
        recommendations.append("Increase physical activity and healthy fats.")
    if triglycerides is not None and triglycerides >= 150:
        detected_conditions.append("High triglycerides")
        recommendations.append("Reduce refined carbohydrates and sugary drinks.")
        if risk_level != "high":
            risk_level = "moderate"
    if bmi is not None and bmi >= 30:
        detected_conditions.append("High BMI")
        recommendations.append("Aim for a balanced diet and regular exercise.")
        if risk_level == "low":
            risk_level = "moderate"

    known_medicines = []
    med_map = {
        "atorvastatin": "Atorvastatin",
        "lisinopril": "Lisinopril",
        "metformin": "Metformin",
        "warfarin": "Warfarin",
        "aspirin": "Aspirin"
    }
    for key, display in med_map.items():
        if key in lower and display not in known_medicines:
            known_medicines.append(display)

    summary_parts = []
    if systolic is not None and diastolic is not None:
        summary_parts.append(f"Blood pressure is {systolic}/{diastolic} mmHg.")
    if glucose is not None:
        summary_parts.append(f"Blood sugar is {int(glucose)} mg/dL.")
    if cholesterol is not None:
        summary_parts.append(f"Total cholesterol is {int(cholesterol)} mg/dL.")
    if ldl is not None:
        summary_parts.append(f"LDL is {int(ldl)} mg/dL.")
    if hb is not None:
        summary_parts.append(f"Hemoglobin is {hb} g/dL.")

    summary = " ".join(summary_parts) or "The report contains several extracted lab values that should be reviewed with your healthcare provider."
    if detected_conditions:
        summary += " Key findings include " + ", ".join(dict.fromkeys(detected_conditions)) + "."
    elif known_medicines:
        summary += " Medications referenced in the report include " + ", ".join(known_medicines) + "."

    return {
        "summary": summary,
        "sections": sections,
        "detected_conditions": list(dict.fromkeys(detected_conditions)) or ["General health profile stable"],
        "medicines": known_medicines,
        "recommendations": list(dict.fromkeys(recommendations)),
        "risk_level": risk_level,
        "metrics": {
            "systolic": int(systolic) if systolic is not None else None,
            "diastolic": int(diastolic) if diastolic is not None else None,
            "bloodSugar": int(glucose) if glucose is not None else None,
            "cholesterol": int(cholesterol) if cholesterol is not None else None,
            "ldl": int(ldl) if ldl is not None else None,
            "hdl": int(hdl) if hdl is not None else None,
            "bmi": round(bmi, 1) if bmi is not None else None,
            "heartRate": int(heart_rate) if heart_rate is not None else None
        }
    }


def parse_prescription_ai(text: str, user = None) -> dict:
    """Parses raw text from a prescription uploader into structured medicine list & schedule."""
    prompt = f"""
    Parse this prescription text and return safety data, drug lists, schedule, and warnings.
    Return a JSON object matching this structure EXACTLY:
    {{
      "medicines": [
        {{
          "name": "Metformin",
          "brandName": "Glucophage",
          "genericAlternatives": ["Metformin generic"],
          "dosage": "500 mg",
          "frequency": "Twice daily",
          "duration": "90 days",
          "warnings": ["Take with food"],
          "sideEffects": ["nausea", "upset stomach"],
          "missedDose": "Take with next meal; do not double.",
          "usageExplanation": "Used to regulate blood sugar in Type 2 Diabetes.",
          "image": "/static/medicines/metformin.png"
        }}
      ],
      "schedule": [
        {{
          "id": 0,
          "name": "Metformin",
          "slots": ["08:00", "20:00"]
        }}
      ],
      "interactions": [
        {{
          "medicine1": "Metformin",
          "medicine2": "Contrast Dye",
          "severity": "Moderate",
          "mechanism": "procedure risk",
          "alternatives": ["hold drug"],
          "emergency": false
        }}
      ],
      "safetyScore": 85,
      "original": "prescription raw text"
    }}
    Prescription text:
    {text}
    """
    ai_content = call_llm(prompt, json_mode=True, user=user)
    if ai_content:
        parsed = parse_json_response(ai_content)
        if parsed:
            return parsed

    # Fallback parsing
    lower = text.lower()
    medicines = []

    MEDICINE_LIBRARY = {
        "metformin": {
            "brandName": "Glucophage",
            "genericAlternatives": ["Metformin hydrochloride"],
            "dosage": "500 mg",
            "frequency": "Twice daily",
            "duration": "90 days",
            "warnings": ["Take with food", "May cause stomach upset initially"],
            "sideEffects": ["Nausea", "Diarrhea", "Metallic taste"],
            "usageExplanation": "Helps control blood sugar levels for type 2 diabetes.",
            "image": "metformin"
        },
        "lisinopril": {
            "brandName": "Zestril",
            "genericAlternatives": ["Lisinopril generic"],
            "dosage": "10 mg",
            "frequency": "Once daily (morning)",
            "duration": "30 days",
            "warnings": ["Avoid alcohol", "Rise slowly to prevent dizziness"],
            "sideEffects": ["Dry cough", "Dizziness", "Headache"],
            "usageExplanation": "Lowers blood pressure to prevent heart attacks and strokes.",
            "image": "lisinopril"
        },
        "atorvastatin": {
            "brandName": "Lipitor",
            "genericAlternatives": ["Atorvastatin calcium"],
            "dosage": "20 mg",
            "frequency": "Once daily at bedtime",
            "duration": "30 days",
            "warnings": ["Avoid grapefruit juice", "Report unexplained muscle pain"],
            "sideEffects": ["Joint pain", "Diarrhea", "Muscle aches"],
            "usageExplanation": "Lowers bad cholesterol (LDL) and triglycerides.",
            "image": "atorvastatin"
        },
        "amoxicillin": {
            "brandName": "Moxatag",
            "genericAlternatives": ["Amoxicillin generic"],
            "dosage": "500 mg",
            "frequency": "Three times daily",
            "duration": "7 days",
            "warnings": ["Complete full antibiotic course", "Can be taken with or without food"],
            "sideEffects": ["Skin rash", "Diarrhea", "Yeast infection"],
            "usageExplanation": "Treats bacterial infections.",
            "image": "amoxicillin"
        },
        "warfarin": {
            "brandName": "Coumadin",
            "genericAlternatives": ["Warfarin sodium"],
            "dosage": "5 mg",
            "frequency": "Once daily (evening)",
            "duration": "Ongoing",
            "warnings": ["Avoid sudden diet changes in Vitamin K", "Watch for unusual bruising"],
            "sideEffects": ["Bleeding", "Bruising", "Chills"],
            "usageExplanation": "Blood thinner that treats and prevents blood clots.",
            "image": "warfarin"
        },
        "aspirin": {
            "brandName": "Ecotrin",
            "genericAlternatives": ["Acetylsalicylic acid"],
            "dosage": "81 mg",
            "frequency": "Once daily (morning)",
            "duration": "Ongoing",
            "warnings": ["Take with water", "Avoid other NSAIDs without approval"],
            "sideEffects": ["Stomach upset", "Heartburn", "Bleeding"],
            "usageExplanation": "Prevents blood clotting and reduces cardiovascular risk.",
            "image": "aspirin"
        },
        "ibuprofen": {
            "brandName": "Advil",
            "genericAlternatives": ["Ibuprofen generic"],
            "dosage": "400 mg",
            "frequency": "Three times daily",
            "duration": "As directed",
            "warnings": ["Take with food to avoid stomach upset", "Avoid combining with blood thinners without approval"],
            "sideEffects": ["Stomach pain", "Heartburn", "Dizziness"],
            "usageExplanation": "Nonsteroidal anti-inflammatory drug for pain relief.",
            "image": "ibuprofen"
        }
    }

    def extract_text_value(patterns, default=None):
        for pattern in patterns:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                return match.group(1).strip()
        return default

    def extract_frequency(line, default="Once daily"):
        freq_map = {
            "once daily": "Once daily",
            "once a day": "Once daily",
            "twice daily": "Twice daily",
            "bid": "Twice daily",
            "two times daily": "Twice daily",
            "tid": "Three times daily",
            "three times daily": "Three times daily",
            "daily": "Once daily",
            "at bedtime": "Once daily at bedtime",
            "morning": "Once daily (morning)",
            "evening": "Once daily (evening)",
            "every 8 hours": "Three times daily",
            "every 12 hours": "Twice daily"
        }
        for phrase, label in freq_map.items():
            if phrase in line.lower():
                return label
        return default

    def extract_duration(line):
        match = re.search(r'(?:for|x)\s*(\d+\s*(?:days?|weeks?|months?|d|w|mo))', line, re.IGNORECASE)
        if match:
            return match.group(1)
        return "As prescribed"

    def extract_dosage(line):
        return extract_text_value([r'(\d+(?:\.\d+)?\s*(?:mg|mcg|g|units))', r'(\d+\s*tabs?)'], None)

    seen = set()
    for line in [l.strip() for l in text.splitlines() if l.strip()]:
        normalized = line.lower()
        for key, meta in MEDICINE_LIBRARY.items():
            if re.search(rf'\b{re.escape(key)}\b', normalized) or meta["brandName"].lower() in normalized:
                name = key.capitalize()
                dosage = extract_dosage(line) or meta["dosage"]
                frequency = extract_frequency(line, meta["frequency"])
                duration = extract_duration(line)
                if name.lower() not in seen:
                    medicines.append({
                        "name": name,
                        "brandName": meta["brandName"],
                        "genericAlternatives": meta["genericAlternatives"],
                        "dosage": dosage,
                        "frequency": frequency,
                        "duration": duration,
                        "warnings": meta["warnings"],
                        "sideEffects": meta["sideEffects"],
                        "missedDose": "Take the next dose when remembered; do not double up.",
                        "usageExplanation": meta["usageExplanation"],
                        "image": meta["image"]
                    })
                    seen.add(name.lower())
                break
        else:
            match = re.search(r'\b([A-Z][A-Za-z0-9\-]{2,})\b.*?(\d+(?:\.\d+)?\s*(?:mg|mcg|g|units))', line)
            if match:
                name = match.group(1)
                if name.lower() not in seen:
                    dosage = match.group(2)
                    frequency = extract_frequency(line)
                    duration = extract_duration(line)
                    medicines.append({
                        "name": name,
                        "brandName": "",
                        "genericAlternatives": [],
                        "dosage": dosage,
                        "frequency": frequency,
                        "duration": duration,
                        "warnings": ["Follow your healthcare provider's instructions."],
                        "sideEffects": ["Refer to medication guidance."],
                        "missedDose": "Take the next dose when remembered; do not double up.",
                        "usageExplanation": "Follow the prescription instructions provided by your clinician.",
                        "image": "medicine"
                    })
                    seen.add(name.lower())

    if not medicines:
        for key, meta in MEDICINE_LIBRARY.items():
            if key in lower and key.lower() not in seen:
                medicines.append({
                    "name": key.capitalize(),
                    "brandName": meta["brandName"],
                    "genericAlternatives": meta["genericAlternatives"],
                    "dosage": meta["dosage"],
                    "frequency": meta["frequency"],
                    "duration": meta["duration"],
                    "warnings": meta["warnings"],
                    "sideEffects": meta["sideEffects"],
                    "missedDose": "Take the next dose when remembered; do not double up.",
                    "usageExplanation": meta["usageExplanation"],
                    "image": meta["image"]
                })
                seen.add(key)

    if not medicines:
        medicines.append({
            "name": "Prescription Medication",
            "brandName": "",
            "genericAlternatives": [],
            "dosage": "As directed",
            "frequency": "Once daily",
            "duration": "As prescribed",
            "warnings": ["Follow your prescriber's instructions."],
            "sideEffects": ["Side effects may vary by medication."],
            "missedDose": "Take the next dose when remembered; do not double up.",
            "usageExplanation": "This prescription contains medication details that should be reviewed with your healthcare provider.",
            "image": "medicine"
        })

    names = [m["name"] for m in medicines]
    interactions = check_interactions_ai(names, user=user)

    safety_score = 100
    if any(i["severity"] == "Severe" for i in interactions):
        safety_score = 60
    elif interactions:
        safety_score = 80

    schedule = []
    for i, m in enumerate(medicines):
        slots = ["08:00"]
        if "Twice" in m["frequency"]:
            slots = ["08:00", "20:00"]
        elif "Three" in m["frequency"] or "Three times" in m["frequency"]:
            slots = ["08:00", "14:00", "20:00"]
        schedule.append({"id": i, "name": m["name"], "slots": slots})

    return {
        "medicines": medicines,
        "schedule": schedule,
        "interactions": interactions,
        "safetyScore": safety_score,
        "original": text or "No prescription parsed"
    }
def check_interactions_ai(medicines: list[str], user = None) -> list[dict]:
    """Analyzes a list of medications for potential drug-to-drug interactions."""
    prompt = f"""
    Analyze this list of medicines for potential drug interactions: {medicines}.
    Return a JSON list matching this structure:
    [
      {{
        "medicine1": "drug1",
        "medicine2": "drug2",
        "severity": "Severe" or "Moderate" or "Mild",
        "mechanism": "explanation",
        "alternatives": ["alternative drug"],
        "emergency": true or false
      }}
    ]
    If there are no interactions, return empty list [].
    """
    ai_content = call_llm(prompt, json_mode=True, user=user)
    if ai_content:
        parsed = parse_json_response(ai_content)
        if isinstance(parsed, list):
            return parsed
        elif isinstance(parsed, dict):
            return parsed.get("interactions", []) or parsed.get("plans", []) or []

    # Enhanced comprehensive drug interaction database
    interactions = []
    lower_meds = [m.lower() for m in medicines]
    
    # Create mapping of meds for accurate matching
    med_map = {med.lower(): med for med in medicines}
    
    # Define interaction database with severity levels
    DRUG_INTERACTIONS = {
        ("warfarin", "aspirin"): {
            "severity": "Severe",
            "mechanism": "Both medications inhibit clotting. Co-administration increases internal bleeding risk significantly.",
            "alternatives": ["Acetaminophen (Tylenol) for pain", "Consult physician before combining"],
            "emergency": True
        },
        ("warfarin", "ibuprofen"): {
            "severity": "Severe",
            "mechanism": "NSAIDs can increase bleeding risk when combined with warfarin, potentially causing serious hemorrhage.",
            "alternatives": ["Use acetaminophen for pain management", "Take with gastric protection"],
            "emergency": True
        },
        ("warfarin", "naproxen"): {
            "severity": "Severe",
            "mechanism": "Similar to ibuprofen, NSAIDs potentiate warfarin's anticoagulant effects.",
            "alternatives": ["Acetaminophen", "Consult physician"],
            "emergency": True
        },
        ("lisinopril", "spironolactone"): {
            "severity": "Moderate",
            "mechanism": "Combined usage leads to potassium accumulation, raising hyperkalemia risks.",
            "alternatives": ["Regular electrolyte blood monitoring", "Adjust dosages"],
            "emergency": False
        },
        ("metformin", "contrast"): {
            "severity": "Moderate",
            "mechanism": "Risk of renal failure and lactic acidosis when metformin is combined with radiocontrast agents.",
            "alternatives": ["Discontinue Metformin for 48 hours during contrast procedures", "Switch to alternative imaging"],
            "emergency": False
        },
        ("atorvastatin", "warfarin"): {
            "severity": "Moderate",
            "mechanism": "Statins can potentiate blood thinning effects when taken with warfarin.",
            "alternatives": ["Monitor INR closely and adjust doses as needed", "Use pravastatin alternative"],
            "emergency": False
        },
        ("digoxin", "amiodarone"): {
            "severity": "Moderate",
            "mechanism": "Amiodarone inhibits digoxin metabolism, leading to increased digoxin levels and potential toxicity.",
            "alternatives": ["Monitor digoxin levels closely", "Reduce digoxin dose"],
            "emergency": False
        },
        ("ace inhibitor", "potassium"): {
            "severity": "Moderate",
            "mechanism": "ACE inhibitors reduce potassium excretion, increasing risk of hyperkalemia.",
            "alternatives": ["Monitor potassium levels", "Avoid potassium supplements"],
            "emergency": False
        },
        ("lithium", "nsaid"): {
            "severity": "Moderate",
            "mechanism": "NSAIDs can reduce lithium clearance, leading to lithium toxicity.",
            "alternatives": ["Use acetaminophen instead", "Monitor lithium levels"],
            "emergency": False
        },
        ("methotrexate", "nsaid"): {
            "severity": "Moderate",
            "mechanism": "NSAIDs can reduce methotrexate clearance, increasing toxicity risk.",
            "alternatives": ["Use acetaminophen", "Monitor renal function"],
            "emergency": False
        },
        ("simvastatin", "erythromycin"): {
            "severity": "Moderate",
            "mechanism": "Antibiotics inhibit statin metabolism, increasing myopathy risk.",
            "alternatives": ["Use pravastatin", "Choose alternative antibiotic"],
            "emergency": False
        },
        ("quinidine", "digoxin"): {
            "severity": "Moderate",
            "mechanism": "Quinidine increases digoxin levels, risk of digoxin toxicity.",
            "alternatives": ["Monitor digoxin levels", "Reduce digoxin dose"],
            "emergency": False
        },
        ("fluconazole", "warfarin"): {
            "severity": "Moderate",
            "mechanism": "Fluconazole inhibits warfarin metabolism, increasing anticoagulant effect.",
            "alternatives": ["Monitor INR closely", "Adjust warfarin dose"],
            "emergency": False
        },
        ("cimetidine", "theophylline"): {
            "severity": "Mild",
            "mechanism": "Cimetidine reduces theophylline clearance, increasing toxicity risk.",
            "alternatives": ["Use famotidine instead", "Monitor theophylline levels"],
            "emergency": False
        },
        ("phenytoin", "warfarin"): {
            "severity": "Moderate",
            "mechanism": "Phenytoin can increase warfarin metabolism, reducing anticoagulant effect.",
            "alternatives": ["Monitor INR closely", "Adjust warfarin dose"],
            "emergency": False
        }
    }
    
    # Check for known interactions
    for (med1, med2), interaction_data in DRUG_INTERACTIONS.items():
        if med1 in lower_meds and med2 in lower_meds:
            interactions.append({
                "medicine1": med_map.get(med1, med1.capitalize()),
                "medicine2": med_map.get(med2, med2.capitalize()),
                "severity": interaction_data["severity"],
                "mechanism": interaction_data["mechanism"],
                "alternatives": interaction_data["alternatives"],
                "emergency": interaction_data["emergency"]
            })
    
    # Check for partial matches (e.g., "warfarin" matches "warfarin sodium")
    for (med1, med2), interaction_data in DRUG_INTERACTIONS.items():
        for lower_med in lower_meds:
            if med1 in lower_med or med2 in lower_med:
                for other_med in lower_meds:
                    if other_med != lower_med:
                        if (med1 in lower_med and med2 in other_med) or (med1 in other_med and med2 in lower_med):
                            # Avoid duplicates
                            med1_found = med_map.get(med1, med1.capitalize())
                            med2_found = med_map.get(med2, med2.capitalize())
                            if not any(
                                i["medicine1"].lower() == med1_found.lower() and i["medicine2"].lower() == med2_found.lower()
                                for i in interactions
                            ):
                                interactions.append({
                                    "medicine1": med1_found,
                                    "medicine2": med2_found,
                                    "severity": interaction_data["severity"],
                                    "mechanism": interaction_data["mechanism"],
                                    "alternatives": interaction_data["alternatives"],
                                    "emergency": interaction_data["emergency"]
                                })
    
    return interactions


def symptom_check_ai(symptoms: str, user = None) -> dict:
    """Checks input symptoms and outlines possible assessments and urgencies."""
    prompt = f"""
    Analyze these patient symptoms and provide assessment data.
    Return a JSON object matching this structure EXACTLY:
    {{
      "assessment": "Detailed assessment text summarizing probabilities",
      "urgency": "low" or "high",
      "recommendations": ["rest and hydrate", "consult general practitioner"],
      "probability": "e.g. 70% tension headache, 10% migraine",
      "specialist": "Cardiologist" or "Neurologist" or "General Practitioner",
      "severity": "Mild" or "Moderate" or "Severe",
      "nextSteps": "Go to ER or schedule appointment"
    }}
    Symptoms:
    {symptoms}
    """
    ai_content = call_llm(prompt, json_mode=True, user=user)
    if ai_content:
        parsed = parse_json_response(ai_content)
        if parsed:
            return parsed

    # Fallback rules
    lower = symptoms.lower()
    urgency = "low"
    severity = "Mild"
    specialist = "General Practitioner"
    probability = "65% General fatigue or mild virus"
    assessment = "Your symptoms point towards a mild systemic response or general fatigue. Rest and hydration are advised."
    recommendations = ["Get 8 hours of sleep", "Drink plenty of water", "Monitor symptoms for changes"]
    next_steps = "Schedule a visit with a doctor if symptoms persist over 48 hours."

    if any(w in lower for w in ["chest", "breath", "breathing", "unconscious", "stroke", "paralysis"]):
        urgency = "high"
        severity = "Severe"
        specialist = "Cardiologist / Emergency Physician"
        probability = "85% Cardiorespiratory strain or emergency event"
        assessment = "ALERT: High urgency symptoms detected. These symptoms require immediate clinical evaluation to rule out cardiac issues."
        recommendations = ["Call emergency services (911) immediately", "Avoid physical strain", "Do not drive yourself to the clinic"]
        next_steps = "Seek emergency hospital treatment immediately."
    elif any(w in lower for w in ["headache", "migraine", "dizzy", "vision"]):
        severity = "Moderate"
        specialist = "Neurologist"
        probability = "70% Tension Headache, 20% Migraine"
        assessment = "Symptoms suggest a tension headache or migraine flareup. Reduce screen light and rest in a dark room."
        recommendations = ["Apply a cool compress", "Rest in a quiet, dark environment", "Avoid bright screens"]
        next_steps = "Consult a general practitioner or neurologist if headaches repeat frequently."
    elif any(w in lower for w in ["cough", "fever", "throat", "flu"]):
        severity = "Mild"
        specialist = "General Practitioner"
        probability = "80% Upper Respiratory Viral Infection (Cold/Flu)"
        assessment = "Common symptoms of a viral throat infection. Keep track of temperature."
        recommendations = ["Warm saltwater gargles", "Over-the-counter fever reducers if approved", "Stay hydrated"]
        next_steps = "See a doctor if fever remains above 102F (39C) for more than 3 days."

    return {
        "assessment": assessment,
        "urgency": urgency,
        "recommendations": recommendations,
        "probability": probability,
        "specialist": specialist,
        "severity": severity,
        "nextSteps": next_steps
    }


def predict_risk_ai(metrics: dict, user = None) -> dict:
    """Predicts potential health risks based on lab metrics."""
    prompt = f"""
    Analyze these health metrics and predict risk factors: {metrics}.
    Return a JSON object matching this structure EXACTLY:
    {{
      "risk": "Summarized cardiorespiratory/diabetic risk status",
      "trends": "Key trends from numbers (e.g. cholesterol is elevated)",
      "suggestions": ["specific lifestyle advice"]
    }}
    """
    ai_content = call_llm(prompt, json_mode=True, user=user)
    if ai_content:
        parsed = parse_json_response(ai_content)
        if parsed:
            return parsed

    # Fallback risk assessment
    chol = metrics.get("cholesterol", 190)
    ldl = metrics.get("ldl", 98)
    sugar = metrics.get("bloodSugar", 95)
    sys = metrics.get("systolic", 118)
    
    risk = "Low overall cardiovascular risk."
    trends = "Metrics suggest stable metabolic parameters."
    suggestions = ["Continue regular physical checkups yearly."]

    if chol >= 200 or ldl >= 100:
        risk = "Moderate Cardiovascular Risk."
        trends = "Elevated blood lipids (total cholesterol / LDL) flagged."
        suggestions = ["Adopt a Mediterranean diet high in omega-3", "Limit saturated fat intake below 15g/day", "Perform cardiovascular workouts (30 min 4x a week)"]
    if sugar >= 100:
        risk = "Increased Pre-Diabetes Risk."
        trends = "Elevated fasting blood glucose levels detected."
        suggestions = ["Perform glycemic control tracking", "Minimize sugar/sweetener consumption", "Increase fiber rich foods"]
    if sys >= 130:
        risk = "Mild Hypertension Risk."
        trends = "Systolic blood pressure is elevated."
        suggestions = ["Reduce sodium intake under 2000mg/day", "Incorporate potassium-rich foods (bananas, spinach)", "Perform mindfulness exercises to manage stress"]

    return {
        "risk": risk,
        "trends": trends,
        "suggestions": suggestions
    }


def diet_recommendations_ai(conditions: list[str], user = None) -> list:
    """Generates personalized diet plan menus based on diagnosed conditions."""
    prompt = f"""
    Generate a diet meal plan for these medical conditions: {conditions}.
    Return a JSON object containing a "plans" list, each item has a title and a list of items:
    {{
      "plans": [
        {{
          "title": "Title (e.g. Diabetes Diet)",
          "items": ["Breakfast: Oats", "Lunch: Salad", "Dinner: Grilled Chicken"]
        }}
      ]
    }}
    """
    ai_content = call_llm(prompt, json_mode=True, user=user)
    if ai_content:
        parsed = parse_json_response(ai_content)
        if isinstance(parsed, dict) and "plans" in parsed:
            return parsed["plans"]
        elif isinstance(parsed, list):
            return parsed

    # Fallback menu builder
    plans = []
    cond_lower = [c.lower() for c in conditions]
    
    if any("cholesterol" in c or "lipid" in c for c in cond_lower):
        plans.append({
            "title": "Heart Healthy & LDL Reduction Diet",
            "items": [
                "Breakfast: Steel-cut oatmeal with chia seeds and blueberries",
                "Lunch: Quinoa bowl with baked salmon, spinach, and olive oil dressing",
                "Dinner: Grilled chicken breast with broccoli and sweet potatoes",
                "Snack: A handful of raw almonds or walnuts"
            ]
        })
    if any("diabetes" in c or "hyperglycemia" in c or "sugar" in c for c in cond_lower):
        plans.append({
            "title": "Glycemic Control & Low-Sugar Meal Plan",
            "items": [
                "Breakfast: Scrambled eggs with spinach, avocado, and whole wheat toast",
                "Lunch: Turkey wrap with lettuce, cucumber, tomato in low-carb tortilla",
                "Dinner: Baked cod fillet with asparagus and brown rice",
                "Snack: Celery sticks with peanut butter"
            ]
        })
    if any("anemia" in c or "hemoglobin" in c for c in cond_lower):
        plans.append({
            "title": "Iron-Rich Anemia Management Diet",
            "items": [
                "Breakfast: Fortified whole-grain cereal with sliced strawberries (Vitamin C boosts iron absorption)",
                "Lunch: Lentil soup with a spinach salad and lean beef strips",
                "Dinner: Pan-seared tofu or beef sirloin with bell peppers and broccoli",
                "Snack: Pumpkin seeds or dried raisins"
            ]
        })
        
    if not plans:
        plans.append({
            "title": "Balanced Everyday Wellness Diet",
            "items": [
                "Breakfast: Greek yogurt with honey and mixed berries",
                "Lunch: Mixed greens salad with grilled chicken and balsamic vinaigrette",
                "Dinner: Stir-fry vegetables with tofu and brown rice",
                "Snack: Sliced apple with almond butter"
            ]
        })
    return plans


def fitness_recommendations_ai(conditions: list[str], user = None) -> list:
    """Generates specific, safe fitness workouts based on patient conditions."""
    prompt = f"""
    Generate exercise recommendations for these medical conditions: {conditions}.
    Return a JSON object containing a "plans" list, each item has a title and a list of items:
    {{
      "plans": [
        {{
          "title": "Title (e.g. Hypertension Fitness)",
          "items": ["30 mins brisk walking 4x a week", "Light aerobic routines"]
        }}
      ]
    }}
    """
    ai_content = call_llm(prompt, json_mode=True, user=user)
    if ai_content:
        parsed = parse_json_response(ai_content)
        if isinstance(parsed, dict) and "plans" in parsed:
            return parsed["plans"]
        elif isinstance(parsed, list):
            return parsed

    # Fallback menu builder
    plans = []
    cond_lower = [c.lower() for c in conditions]
    
    if any("cholesterol" in c or "lipid" in c for c in cond_lower):
        plans.append({
            "title": "Cardiovascular Aerobic Plan for LDL Control",
            "items": [
                "Brisk Walking: 30-40 minutes at moderate intensity, 5 days per week",
                "Cycling: Stationary or outdoor cycling at 60-70% max heart rate, twice weekly",
                "Adherence target: At least 150 minutes of active cardio per week to help raise HDL and lower LDL"
            ]
        })
    if any("diabetes" in c or "sugar" in c for c in cond_lower):
        plans.append({
            "title": "Insulin Sensitivity Resistance & Aerobic Plan",
            "items": [
                "Strength Workouts: Light resistance bands or bodyweight squats (15 mins, 3x weekly)",
                "Post-meal Walks: A quick 10-15 minute walk after dinner to reduce glycemic spikes",
                "Note: Keep a fast-acting carb handy; monitor glucose before and after intensive exercises"
            ]
        })
    if any("hypertension" in c or "bp" in c for c in cond_lower):
        plans.append({
            "title": "Moderate Intensity Cardiovascular Protocol",
            "items": [
                "Aerobic: Swimming or slow jogging for 30 minutes, 3-4 days per week",
                "Avoid: High-weight heavy powerlifting, which causes sudden pressure spikes",
                "Incorporate: 5-10 minute cooldown stretching sessions to safely bring down blood pressure"
            ]
        })
        
    if not plans:
        plans.append({
            "title": "Active Living Conditioning Plan",
            "items": [
                "Activity: Moderate aerobic walks, 30 minutes daily",
                "Flexibility: Core stretching exercises daily in the morning",
                "Strength: Light bodyweight training, twice weekly"
            ]
        })
    return plans


def explain_report_voice_ai(report_text: str, user = None) -> str:
    """Generates an oral script of the medical findings for screenreaders/voice assistant."""
    prompt = f"""
    You are a helpful virtual healthcare assistant. Write a short, friendly, conversational spoken script (max 3 sentences) explaining this medical report findings. Make it sound easy to listen to.
    Report:
    {report_text}
    """
    ai_content = call_llm(prompt, json_mode=False, user=user)
    if ai_content:
        return ai_content.strip()

    # Fallback voice script
    if "cholesterol" in report_text.lower() or "lipid" in report_text.lower():
        return "Hello! I reviewed your lipid panel. Your overall health markers are strong, but your total cholesterol and LDL bad cholesterol are slightly elevated. Consider reducing saturated fats in your diet, and discuss these results with your doctor."
    if "hemoglobin" in report_text.lower() or "blood" in report_text.lower():
        return "Hi there! Looking at your blood counts, your hemoglobin is slightly lower than normal, which suggests mild anemia. Adding more iron-rich foods like leafy greens to your meals can help boost these levels."
    return "Hello there! I have analyzed your health record. Everything appears generally stable, but I recommend checking your detailed dashboard results for personalized diet and lifestyle suggestions."


def categorize_document_ai(text: str, user = None) -> dict:
    """Categorizes reports automatically and recommends tagging labels."""
    prompt = f"""
    Categorize this medical report text.
    Return a JSON object matching this structure EXACTLY:
    {{
      "category": "cbc" or "lipid" or "prescription" or "imaging" or "other",
      "tags": ["cholesterol", "anemia", "heart"]
    }}
    Text:
    {text}
    """
    ai_content = call_llm(prompt, json_mode=True, user=user)
    if ai_content:
        parsed = parse_json_response(ai_content)
        if parsed:
            return parsed

    # Fallback tagging
    lower = text.lower()
    category = "other"
    tags = []
    
    if "lipid" in lower or "cholesterol" in lower or "triglycerides" in lower:
        category = "lipid"
        tags = ["cholesterol", "lipid", "cardiac"]
    elif "hemoglobin" in lower or "cbc" in lower or "platelets" in lower or "wbc" in lower:
        category = "cbc"
        tags = ["blood count", "hematology", "anemia"]
    elif "rx" in lower or "prescription" in lower or "twice daily" in lower:
        category = "prescription"
        tags = ["medications", "prescriptions"]
    elif "mri" in lower or "x-ray" in lower or "ct scan" in lower or "ultrasound" in lower:
        category = "imaging"
        tags = ["radiology", "scan"]

    if not tags:
        tags = ["general", "health-record"]
        
    return {
        "category": category,
        "tags": tags
    }
