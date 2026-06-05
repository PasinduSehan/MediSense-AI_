"""
Advanced Medical Analysis Service
- Enhanced medication extraction
- Comprehensive drug interactions
- Health timeline predictions
- Lab value extraction with interpretations
- Future health recommendations
"""

import json
import re
from datetime import datetime, timedelta
from app.services.ai_service import call_llm, parse_json_response


# Comprehensive medication database
MEDICATION_DATABASE = {
    "amlodipine": {
        "class": "Calcium Channel Blocker",
        "indication": "Hypertension, Angina",
        "sideEffects": ["Edema", "Flushing", "Headache", "Palpitations"],
        "warnings": ["May cause swelling in legs", "Take consistently"],
        "onset": "1-2 weeks",
        "timeToFullEffect": "4-6 weeks"
    },
    "metformin": {
        "class": "Biguanide",
        "indication": "Type 2 Diabetes",
        "sideEffects": ["Nausea", "Diarrhea", "Metallic taste", "Stomach upset"],
        "warnings": ["Take with food", "Avoid in renal failure"],
        "onset": "Few days",
        "timeToFullEffect": "2-4 weeks"
    },
    "atorvastatin": {
        "class": "Statin",
        "indication": "High Cholesterol",
        "sideEffects": ["Muscle pain", "Joint pain", "Fatigue"],
        "warnings": ["Avoid grapefruit", "Monitor liver function"],
        "onset": "2-4 weeks",
        "timeToFullEffect": "6-8 weeks"
    },
    "ecospirin": {
        "class": "Antiplatelet",
        "indication": "Cardiovascular Protection",
        "sideEffects": ["GI upset", "Bleeding risk", "Bruising"],
        "warnings": ["Take with food", "Report unusual bleeding"],
        "onset": "Immediate",
        "timeToFullEffect": "1-3 days"
    },
    "lisinopril": {
        "class": "ACE Inhibitor",
        "indication": "Hypertension, Heart Failure",
        "sideEffects": ["Dry cough", "Dizziness", "Hyperkalemia risk"],
        "warnings": ["Monitor potassium", "Rise slowly from sitting"],
        "onset": "1 hour",
        "timeToFullEffect": "2-4 weeks"
    },
    "warfarin": {
        "class": "Anticoagulant",
        "indication": "Blood Clot Prevention",
        "sideEffects": ["Bleeding", "Bruising", "Hair loss"],
        "warnings": ["Requires INR monitoring", "Many drug interactions"],
        "onset": "12-24 hours",
        "timeToFullEffect": "3-5 days"
    }
}

# Drug interaction severity database
DRUG_INTERACTIONS_DB = {
    ("warfarin", "aspirin"): {"severity": "Severe", "risk": 95, "mechanism": "Increased bleeding risk"},
    ("warfarin", "ibuprofen"): {"severity": "Severe", "risk": 90, "mechanism": "Increased GI bleeding"},
    ("lisinopril", "potassium"): {"severity": "Moderate", "risk": 70, "mechanism": "Hyperkalemia risk"},
    ("metformin", "contrast"): {"severity": "Moderate", "risk": 60, "mechanism": "Lactic acidosis risk"},
    ("atorvastatin", "clarithromycin"): {"severity": "Moderate", "risk": 75, "mechanism": "Increased statin levels"},
    ("amlodipine", "simvastatin"): {"severity": "Moderate", "risk": 65, "mechanism": "Increased statin levels"},
}

# Lab reference ranges
LAB_RANGES = {
    "hemoglobin": {"low": 12.0, "high": 17.5, "unit": "g/dL", "description": "Oxygen-carrying capacity"},
    "wbc": {"low": 4.5, "high": 11.0, "unit": "x10^9/L", "description": "Immune cells"},
    "platelets": {"low": 150, "high": 400, "unit": "x10^9/L", "description": "Blood clotting"},
    "glucose_fasting": {"low": 70, "high": 99, "unit": "mg/dL", "description": "Blood sugar"},
    "hba1c": {"low": 0, "high": 5.7, "unit": "%", "description": "Average blood sugar (3 months)"},
    "total_cholesterol": {"low": 0, "high": 199, "unit": "mg/dL", "description": "Total cholesterol"},
    "ldl": {"low": 0, "high": 99, "unit": "mg/dL", "description": "Bad cholesterol"},
    "hdl": {"low": 40, "high": 999, "unit": "mg/dL", "description": "Good cholesterol"},
    "triglycerides": {"low": 0, "high": 149, "unit": "mg/dL", "description": "Fat in blood"},
    "bp_systolic": {"low": 0, "high": 139, "unit": "mmHg", "description": "Top number"},
    "bp_diastolic": {"low": 0, "high": 89, "unit": "mmHg", "description": "Bottom number"},
}


def _normalize_interaction(ix: dict) -> dict:
    """Normalize interaction keys to medicine1/medicine2 for frontend compatibility."""
    return {
        "medicine1": ix.get("medicine1") or ix.get("drug1") or "Unknown",
        "medicine2": ix.get("medicine2") or ix.get("drug2") or "Unknown",
        "severity": ix.get("severity", "Mild"),
        "mechanism": ix.get("mechanism") or ix.get("recommendation") or ix.get("description", ""),
        "alternatives": ix.get("alternatives", []),
        "emergency": bool(ix.get("emergency") or ix.get("severity") == "Severe"),
        "riskPercentage": ix.get("riskPercentage") or ix.get("risk"),
    }


def extract_medications_advanced(text: str, user=None) -> list:
    """Extract medications with enhanced parsing."""
    medications = []
    
    # Try AI extraction first
    prompt = f"""
    Extract all medications from this medical text. For each medication, identify:
    - Medicine name
    - Dosage
    - Frequency
    - Duration
    - Route (oral, injection, etc.)
    
    Return a JSON array of objects with keys: name, dosage, frequency, duration, route
    
    Text: {text}
    """
    
    ai_response = call_llm(prompt, json_mode=True, user=user)
    if ai_response:
        parsed = parse_json_response(ai_response)
        if isinstance(parsed, list):
            medications.extend(parsed)
        elif isinstance(parsed, dict) and parsed.get("medications"):
            medications.extend(parsed["medications"])
    
    # Fallback pattern matching
    med_patterns = [
        r'(\w+)\s+(\d+(?:\.\d+)?(?:mg|mcg|g|ml|units)?)\s+(?:tablet|tab|capsule|cap|injection|iv)?(?:\s+)?(?:once|twice|three times|daily|bd|tid|od)?(?:\s+)?(?:daily|for)?(?:\s+)?(\d+)?(?:days|weeks|months)?',
    ]
    
    for pattern in med_patterns:
        matches = re.finditer(pattern, text, re.IGNORECASE)
        for match in matches:
            med_name = match.group(1)
            if med_name.lower() not in [m.get("name", "").lower() for m in medications]:
                medications.append({
                    "name": med_name,
                    "dosage": match.group(2) if len(match.groups()) > 1 else "Unknown",
                    "frequency": "As directed",
                    "duration": f"{match.group(3)} days" if len(match.groups()) > 2 and match.group(3) else "As prescribed"
                })
    
    return medications


def extract_lab_values(text: str, user=None) -> dict:
    """Extract lab values with interpretation."""
    labs = {}
    
    # AI extraction
    prompt = f"""
    Extract all laboratory values from this medical text.
    For each value, identify: name, value, unit
    Return JSON object with keys like: hemoglobin, wbc, glucose, cholesterol, ldl, hdl, etc.
    
    Text: {text}
    """
    
    ai_response = call_llm(prompt, json_mode=True, user=user)
    if ai_response:
        parsed = parse_json_response(ai_response)
        if isinstance(parsed, dict):
            labs.update(parsed)
    
    # Pattern matching fallback
    patterns = {
        "hemoglobin": [r"hemoglobin[:\s]+(\d+\.?\d*)\s*g/dl", r"hb\s*[:=]\s*(\d+\.?\d*)", r"hgb\s*[:=]\s*(\d+\.?\d*)"],
        "wbc": [r"wbc[:\s]+(\d+\.?\d*)", r"white blood cells[:\s]+(\d+\.?\d*)"],
        "glucose": [r"glucose[:\s]+(\d+\.?\d*)", r"blood sugar[:\s]+(\d+\.?\d*)"],
        "cholesterol": [r"total cholesterol[:\s]+(\d+\.?\d*)", r"cholesterol[:\s]+(\d+\.?\d*)"],
        "ldl": [r"ldl[:\s]+(\d+\.?\d*)", r"bad cholesterol[:\s]+(\d+\.?\d*)"],
        "hdl": [r"hdl[:\s]+(\d+\.?\d*)", r"good cholesterol[:\s]+(\d+\.?\d*)"],
    }
    
    for key, pats in patterns.items():
        for pat in pats:
            match = re.search(pat, text, re.IGNORECASE)
            if match:
                labs[key] = float(match.group(1))
                break
    
    return labs


def check_drug_interactions_advanced(medications: list, user=None) -> list:
    """Check for drug interactions with detailed analysis."""
    interactions = []
    med_names = [m.get("name", "").lower() for m in medications]
    
    # Check database interactions
    for (drug1, drug2), interaction_data in DRUG_INTERACTIONS_DB.items():
        if drug1 in med_names and drug2 in med_names:
            interactions.append(_normalize_interaction({
                "medicine1": drug1.title(),
                "medicine2": drug2.title(),
                "severity": interaction_data["severity"],
                "riskPercentage": interaction_data["risk"],
                "mechanism": interaction_data["mechanism"],
                "alternatives": [f"Monitor for {interaction_data['mechanism'].lower()}. Consult your doctor."],
                "emergency": interaction_data["severity"] == "Severe",
            }))
    
    # AI-based interaction checking
    prompt = f"""
    Check for drug interactions between these medications:
    {json.dumps([m.get("name") for m in medications])}
    
    Return a JSON array of interactions with: drug1, drug2, severity (Severe/Moderate/Mild), mechanism, recommendation
    Only include actual interactions, not theoretical ones.
    """
    
    ai_response = call_llm(prompt, json_mode=True, user=user)
    if ai_response:
        parsed = parse_json_response(ai_response)
        if isinstance(parsed, list):
            for interaction in parsed:
                normalized = _normalize_interaction(interaction)
                if not any(
                    i.get("medicine1", "").lower() == normalized["medicine1"].lower()
                    and i.get("medicine2", "").lower() == normalized["medicine2"].lower()
                    for i in interactions
                ):
                    interactions.append(normalized)
        elif isinstance(parsed, dict) and parsed.get("interactions"):
            for interaction in parsed["interactions"]:
                normalized = _normalize_interaction(interaction)
                if not any(
                    i.get("medicine1", "").lower() == normalized["medicine1"].lower()
                    and i.get("medicine2", "").lower() == normalized["medicine2"].lower()
                    for i in interactions
                ):
                    interactions.append(normalized)

    return interactions


def generate_health_timeline(medications: list, labs: dict, conditions: list, user=None) -> dict:
    """Generate predicted health timeline."""
    timeline = {
        "day_1": {
            "title": "Day 1 - Initial Response",
            "changes": [],
            "sideEffects": [],
            "monitoring": []
        },
        "day_3": {
            "title": "Day 3 - Early Adjustment",
            "changes": [],
            "sideEffects": [],
            "monitoring": []
        },
        "day_7": {
            "title": "Week 1 - Body Adapting",
            "changes": [],
            "sideEffects": [],
            "monitoring": []
        },
        "day_30": {
            "title": "Month 1 - Therapeutic Effect",
            "changes": [],
            "sideEffects": [],
            "monitoring": []
        }
    }
    
    # Use AI to generate timeline
    prompt = f"""
    Generate a health timeline for patient taking: {json.dumps([m.get("name") for m in medications])}
    With conditions: {json.dumps(conditions)}
    Lab values: {json.dumps(labs)}
    
    Predict what happens on Day 1, Day 3, Week 1, and Month 1.
    For each day/week, provide:
    - What changes might occur
    - Possible side effects 
    - What to monitor
    
    Return JSON with keys: day_1, day_3, day_7, day_30
    Each with: title, changes (array), sideEffects (array), monitoring (array)
    """
    
    ai_response = call_llm(prompt, json_mode=True, user=user)
    if ai_response:
        parsed = parse_json_response(ai_response)
        if isinstance(parsed, dict) and any(parsed.get(k) for k in ("day_1", "day_3", "day_7", "day_30")):
            timeline = parsed

    if not any(timeline[k].get("changes") or timeline[k].get("sideEffects") or timeline[k].get("monitoring") for k in timeline):
        # Fallback predictions
        for med in medications:
            med_name = med.get("name", "").lower()
            med_info = MEDICATION_DATABASE.get(med_name, {})
            
            onset = med_info.get("onset", "Variable")
            full_effect = med_info.get("timeToFullEffect", "2-4 weeks")
            side_effects = med_info.get("sideEffects", [])
            
            timeline["day_1"]["changes"].append(f"{med.get('name')} begins to absorb (onset: {onset})")
            timeline["day_1"]["sideEffects"].extend([f"Possible: {se}" for se in side_effects[:1]])
            timeline["day_1"]["monitoring"].append(f"Take {med.get('name')} as directed")
            
            timeline["day_3"]["sideEffects"].extend(side_effects[:2])
            timeline["day_3"]["monitoring"].append(f"Report any new symptoms related to {med.get('name')}")
            
            timeline["day_7"]["changes"].append(f"{med.get('name')} reaching therapeutic levels")
            timeline["day_7"]["monitoring"].append("Body adjusting to medication")
            
            timeline["day_30"]["changes"].append(f"Full therapeutic effect of {med.get('name')} (expected: {full_effect})")
            timeline["day_30"]["monitoring"].append("Follow-up assessment may be needed")

        if not medications:
            timeline["day_1"]["changes"] = ["Initial health assessment based on lab results"]
            timeline["day_1"]["monitoring"] = ["Review lab values with your healthcare provider"]
            timeline["day_3"]["changes"] = ["Begin implementing recommended lifestyle changes"]
            timeline["day_7"]["changes"] = ["Track symptoms and vital signs daily"]
            timeline["day_7"]["monitoring"] = ["Note any changes in energy, appetite, or symptoms"]
            timeline["day_30"]["changes"] = ["Schedule follow-up lab work to measure progress"]
            timeline["day_30"]["monitoring"] = ["Compare new results with baseline values"]
            if conditions:
                timeline["day_1"]["sideEffects"] = [f"Monitor symptoms related to: {', '.join(conditions[:3])}"]

    return timeline


def generate_detailed_recommendations(medications: list, labs: dict, interactions: list, conditions: list = None, user=None) -> dict:
    """Generate detailed health recommendations."""
    prompt = f"""
    Based on medications: {json.dumps([m.get("name") for m in medications])}
    Lab values: {json.dumps(labs)}
    Conditions: {json.dumps(conditions or [])}
    Interactions: {json.dumps(interactions) if interactions else 'None'}
    
    Provide detailed recommendations for:
    - What to do immediately
    - Dietary recommendations
    - Exercise recommendations
    - Lifestyle changes
    - When to seek medical help
    - Follow-up tests needed
    - Duration of treatment
    
    Return JSON with keys: immediate, diet, exercise, lifestyle, emergencyWarnings, followUp, testsDue, duration
    """
    
    ai_response = call_llm(prompt, json_mode=True, user=user)
    if ai_response:
        parsed = parse_json_response(ai_response)
        if isinstance(parsed, dict) and any(parsed.get(k) for k in ("immediate", "diet", "exercise", "lifestyle")):
            return parsed

    recs = {
        "immediate": ["Take medications as prescribed", "Set medication reminders"],
        "diet": ["Follow prescribed diet", "Stay hydrated with 8 glasses of water daily"],
        "exercise": ["Consult doctor before starting exercise", "Light walking 20-30 minutes daily if approved"],
        "lifestyle": ["Get 7-8 hours of sleep", "Manage stress through relaxation techniques"],
        "emergencyWarnings": ["Seek immediate help if experiencing severe side effects, chest pain, or difficulty breathing"],
        "followUp": ["Follow up with your doctor in 2-4 weeks"],
        "testsDue": ["Repeat lab work in 1 month to track progress"],
        "duration": "As prescribed by doctor"
    }
    if conditions:
        cond_lower = [c.lower() for c in conditions]
        if any("cholesterol" in c or "lipid" in c for c in cond_lower):
            recs["diet"].append("Reduce saturated fats; increase fiber and omega-3 foods")
        if any("diabetes" in c or "sugar" in c or "glucose" in c for c in cond_lower):
            recs["diet"].append("Monitor carbohydrate intake and avoid sugary drinks")
        if any("hypertension" in c or "blood pressure" in c for c in cond_lower):
            recs["lifestyle"].append("Reduce sodium intake below 2000mg per day")
        if any("anemia" in c or "hemoglobin" in c for c in cond_lower):
            recs["diet"].append("Increase iron-rich foods: leafy greens, lean meats, legumes")
    return recs


def generate_comprehensive_analysis(text: str, user=None) -> dict:
    """Generate comprehensive medical analysis."""
    medications = extract_medications_advanced(text, user=user)
    labs = extract_lab_values(text, user=user)
    interactions = check_drug_interactions_advanced(medications, user=user)

    # Extract conditions from text
    conditions = []
    condition_map = {
        "diabetes": "Diabetes",
        "hypertension": "Hypertension",
        "high blood pressure": "Hypertension",
        "heart disease": "Heart Disease",
        "high cholesterol": "High Cholesterol",
        "hyperlipidemia": "High Cholesterol",
        "anemia": "Anemia",
        "hypothyroid": "Hypothyroidism",
        "asthma": "Asthma",
        "copd": "COPD",
    }
    lower_text = text.lower()
    for keyword, label in condition_map.items():
        if keyword in lower_text and label not in conditions:
            conditions.append(label)

    # Also detect medications from known database if AI missed them
    for med_key in MEDICATION_DATABASE:
        if med_key in lower_text:
            if not any(m.get("name", "").lower() == med_key for m in medications):
                medications.append({
                    "name": med_key.title(),
                    "dosage": "As prescribed",
                    "frequency": "As directed",
                    "duration": "As prescribed",
                })

    timeline = generate_health_timeline(medications, labs, conditions, user=user)
    recommendations = generate_detailed_recommendations(medications, labs, interactions, conditions, user=user)

    med_count = len(medications)
    ix_count = len(interactions)
    summary_parts = [f"Comprehensive analysis complete."]
    if med_count:
        summary_parts.append(f"{med_count} medication(s) identified.")
    if conditions:
        summary_parts.append(f"Conditions detected: {', '.join(conditions)}.")
    if labs:
        summary_parts.append(f"{len(labs)} lab value(s) extracted.")
    if ix_count:
        summary_parts.append(f"{ix_count} drug interaction(s) flagged.")
    else:
        summary_parts.append("No significant drug interactions detected.")

    return {
        "medications": medications,
        "labValues": labs,
        "interactions": interactions,
        "conditions": conditions,
        "timeline": timeline,
        "recommendations": recommendations,
        "summary": " ".join(summary_parts),
    }
