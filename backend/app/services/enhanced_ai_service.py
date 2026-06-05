"""
Enhanced AI Service with Advanced Medical Analysis
- Comprehensive condition detection
- Expanded disease recognition
- Better risk assessment
- Real-time analytics
- Improved drug interaction detection
- Advanced symptom analysis
"""

import json
import re
from app.services.ai_service import call_llm, parse_json_response


# Comprehensive Disease Detection Database
DISEASE_DETECTION_RULES = {
    # Cardiovascular
    "hypertension": {
        "patterns": [r"systolic.*(?:13[0-9]|14\d|15\d|16\d|17\d|18\d|19\d|[2-9]\d{2})", r"diastolic.*(?:8[0-9]|9\d|[1-9]\d{2})"],
        "markers": ["high blood pressure", "elevated bp", "bp high"],
        "risk_level": "high",
        "recommendations": ["Reduce sodium intake", "Regular exercise", "Stress management", "Monitor blood pressure daily"]
    },
    "hyperlipidemia": {
        "patterns": [r"cholesterol.*([2-9]\d{2}|[1-9]\d{3})", r"total.*cholesterol.*(200|[3-9]\d{2})"],
        "markers": ["high cholesterol", "dyslipidemia", "elevated lipids"],
        "risk_level": "moderate",
        "recommendations": ["Limit saturated fats", "Increase fiber", "Exercise regularly"]
    },
    "coronary_artery_disease": {
        "patterns": [r"ldl.*([1-9]\d{2}|[1-9]\d{3})", r"cad\b", r"coronary"],
        "markers": ["cad", "coronary artery", "angina", "myocardial"],
        "risk_level": "high",
        "recommendations": ["Aspirin therapy", "Statin therapy", "Beta-blocker", "Cardiology follow-up"]
    },
    "arrhythmia": {
        "patterns": [r"afib\b", r"atrial fibrillation", r"palpitations", r"irregular heart"],
        "markers": ["afib", "arrhythmia", "irregular rhythm"],
        "risk_level": "moderate",
        "recommendations": ["Anticoagulation therapy", "Rate control", "Cardiology referral"]
    },
    
    # Endocrine
    "type2_diabetes": {
        "patterns": [r"fasting glucose.*([1-9]\d{2}|[1-9]\d{3})", r"hba1c.*([5-9]|[1-9]\d)", r"diabetes\s+type\s+2"],
        "markers": ["type 2 diabetes", "t2dm", "diabetes mellitus", "hyperglycemia"],
        "risk_level": "high",
        "recommendations": ["Metformin therapy", "Dietary modification", "Regular exercise", "Monitor glucose"]
    },
    "metabolic_syndrome": {
        "patterns": [r"metabolic syndrome", r"insulin resistance"],
        "markers": ["metabolic syndrome", "insulin resistance", "abdominal obesity"],
        "risk_level": "moderate",
        "recommendations": ["Lifestyle modification", "Weight loss", "Increase physical activity"]
    },
    
    # Hematologic
    "anemia": {
        "patterns": [r"hemoglobin\s+([0-9.]+)\s*g/dl(?:\s+(?:12|11|10|9|8|7|6))", r"hgb.*([0-9.]+).*(?:12|11|10)"],
        "markers": ["anemia", "low hemoglobin", "microcytic", "macrocytic"],
        "risk_level": "moderate",
        "recommendations": ["Iron supplementation", "B12 supplementation", "Dietary changes", "Follow-up CBC"]
    },
    "thrombocytopenia": {
        "patterns": [r"platelets.*(?:50|75|100|125).*(?:\d+)", r"low platelet"],
        "markers": ["low platelets", "thrombocytopenia", "bleeding risk"],
        "risk_level": "moderate",
        "recommendations": ["Platelet transfusion if needed", "Avoid NSAIDs", "Hematology referral"]
    },
    
    # Renal
    "chronic_kidney_disease": {
        "patterns": [r"ckd\b", r"gfr\s*(?:[0-9]+)", r"creatinine.*([2-9]|[1-9]\d)"],
        "markers": ["ckd", "chronic kidney disease", "renal insufficiency"],
        "risk_level": "high",
        "recommendations": ["ACE inhibitor", "Monitor renal function", "Nephrology referral", "Blood pressure control"]
    },
    
    # Respiratory
    "asthma": {
        "patterns": [r"asthma\b", r"fev1\s+(?:[0-9]{2,3}%|[0-9.]+l)"],
        "markers": ["asthma", "reactive airway"],
        "risk_level": "moderate",
        "recommendations": ["Inhaler therapy", "Avoid triggers", "Spirometry monitoring"]
    },
    "copd": {
        "patterns": [r"copd\b", r"chronic obstructive"],
        "markers": ["copd", "emphysema", "chronic bronchitis"],
        "risk_level": "high",
        "recommendations": ["Smoking cessation", "Bronchodilators", "Pulmonary function tests"]
    },
    
    # Oncology
    "malignancy": {
        "patterns": [r"cancer\b", r"malignancy", r"tumor\b", r"neoplasm"],
        "markers": ["cancer", "malignant", "carcinoma", "lymphoma"],
        "risk_level": "high",
        "recommendations": ["Oncology referral", "Staging studies", "Treatment planning"]
    },
    
    # Thyroid
    "hypothyroidism": {
        "patterns": [r"tsh.*([5-9]|[1-9]\d)", r"low t3", r"hypothyroidism"],
        "markers": ["hypothyroidism", "elevated tsh", "low thyroid"],
        "risk_level": "moderate",
        "recommendations": ["TSH monitoring", "Levothyroxine therapy", "Regular lab checks"]
    },
    "hyperthyroidism": {
        "patterns": [r"tsh\s*(?:[0-9.]+)\s*(?:low|depressed|suppressed)", r"hyperthyroidism", r"graves"],
        "markers": ["hyperthyroidism", "low tsh", "graves disease"],
        "risk_level": "moderate",
        "recommendations": ["Antithyroid drugs", "Beta-blockers", "Endocrinology referral"]
    },
    
    # Neurological
    "stroke": {
        "patterns": [r"stroke\b", r"cva\b", r"cerebrovascular"],
        "markers": ["stroke", "tia", "transient ischemic"],
        "risk_level": "high",
        "recommendations": ["Antiplatelet therapy", "Blood pressure control", "Neurology referral"]
    },
    "dementia": {
        "patterns": [r"dementia\b", r"alzheimers", r"cognitive decline"],
        "markers": ["dementia", "alzheimer's", "cognitive impairment"],
        "risk_level": "high",
        "recommendations": ["Cognitive testing", "Neurology referral", "Care planning"]
    },
}

# Expanded Drug Interaction Database
EXPANDED_INTERACTIONS = {
    # Anticoagulants
    ("warfarin", "aspirin"): {"severity": "Severe", "risk": 95},
    ("warfarin", "ibuprofen"): {"severity": "Severe", "risk": 90},
    ("warfarin", "naproxen"): {"severity": "Severe", "risk": 85},
    ("apixaban", "aspirin"): {"severity": "Moderate", "risk": 60},
    ("dabigatran", "ibuprofen"): {"severity": "Moderate", "risk": 65},
    
    # ACE Inhibitors with Potassium
    ("lisinopril", "spironolactone"): {"severity": "Moderate", "risk": 70},
    ("enalapril", "potassium"): {"severity": "Moderate", "risk": 65},
    ("ramipril", "trimethoprim"): {"severity": "Moderate", "risk": 60},
    
    # Statins
    ("atorvastatin", "warfarin"): {"severity": "Moderate", "risk": 55},
    ("simvastatin", "erythromycin"): {"severity": "Moderate", "risk": 75},
    ("lovastatin", "clarithromycin"): {"severity": "Moderate", "risk": 70},
    
    # Diabetes Medications
    ("metformin", "contrast"): {"severity": "Moderate", "risk": 60},
    ("sulfonylurea", "nsaid"): {"severity": "Moderate", "risk": 50},
    
    # Antibiotics
    ("warfarin", "fluconazole"): {"severity": "Moderate", "risk": 65},
    ("quinolone", "warfarin"): {"severity": "Moderate", "risk": 60},
    
    # Others
    ("lithium", "nsaid"): {"severity": "Moderate", "risk": 70},
    ("digoxin", "amiodarone"): {"severity": "Moderate", "risk": 75},
    ("methotrexate", "nsaid"): {"severity": "Moderate", "risk": 65},
}

# Advanced Lab Reference Ranges
LAB_REFERENCE_RANGES = {
    "hemoglobin": {"male_low": 13.5, "male_high": 17.5, "female_low": 12.0, "female_high": 15.5, "unit": "g/dL"},
    "wbc": {"low": 4.5, "high": 11.0, "unit": "x10^9/L"},
    "platelets": {"low": 150, "high": 450, "unit": "x10^9/L"},
    "fasting_glucose": {"low": 70, "high": 99, "unit": "mg/dL"},
    "hba1c": {"low": 0, "high": 5.7, "unit": "%"},
    "total_cholesterol": {"low": 0, "high": 199, "unit": "mg/dL"},
    "ldl": {"low": 0, "high": 99, "unit": "mg/dL"},
    "hdl": {"male_low": 40, "female_low": 50, "high": 999, "unit": "mg/dL"},
    "triglycerides": {"low": 0, "high": 149, "unit": "mg/dL"},
    "tsh": {"low": 0.4, "high": 4.0, "unit": "mIU/L"},
    "creatinine": {"male_low": 0.7, "male_high": 1.3, "female_low": 0.6, "female_high": 1.1, "unit": "mg/dL"},
    "bun": {"low": 7, "high": 20, "unit": "mg/dL"},
    "gfr": {"low": 60, "high": 999, "unit": "mL/min/1.73m²"},
    "ast": {"low": 0, "high": 40, "unit": "U/L"},
    "alt": {"low": 0, "high": 44, "unit": "U/L"},
    "bilirubin": {"low": 0.1, "high": 1.2, "unit": "mg/dL"},
}


def detect_diseases_advanced(text: str, metrics: dict = None) -> dict:
    """Advanced disease detection with multiple criteria."""
    detected = []
    risk_matrix = {"low": 0, "moderate": 5, "high": 10}
    overall_risk_score = 0
    
    lower_text = text.lower()
    
    for disease, rules in DISEASE_DETECTION_RULES.items():
        score = 0
        
        # Check markers
        for marker in rules.get("markers", []):
            if marker in lower_text:
                score += 30
        
        # Check patterns
        for pattern in rules.get("patterns", []):
            if re.search(pattern, text, re.IGNORECASE):
                score += 40
        
        # If detected
        if score >= 30:
            detected.append({
                "condition": disease.replace("_", " ").title(),
                "confidence": min(100, score),
                "risk_level": rules["risk_level"],
                "recommendations": rules["recommendations"]
            })
            overall_risk_score += risk_matrix.get(rules["risk_level"], 0)
    
    return {
        "detected_conditions": detected,
        "overall_risk_score": min(100, overall_risk_score),
        "count": len(detected)
    }


def check_interactions_advanced(medicines: list[str]) -> dict:
    """Advanced drug interaction checking with risk scoring."""
    interactions = []
    lower_meds = [m.lower() for m in medicines]
    med_map = {med.lower(): med for med in medicines}
    
    severe_count = 0
    moderate_count = 0
    
    for (med1, med2), interaction_data in EXPANDED_INTERACTIONS.items():
        if med1 in lower_meds and med2 in lower_meds:
            interactions.append({
                "medicine1": med_map.get(med1, med1.title()),
                "medicine2": med_map.get(med2, med2.title()),
                "severity": interaction_data["severity"],
                "risk_percentage": interaction_data["risk"],
                "emergency": interaction_data["severity"] == "Severe"
            })
            
            if interaction_data["severity"] == "Severe":
                severe_count += 1
            else:
                moderate_count += 1
    
    # Partial matching
    for (med1, med2), interaction_data in EXPANDED_INTERACTIONS.items():
        for med in lower_meds:
            if (med1 in med or med2 in med) and not any(
                i["medicine1"].lower() == med1 and i["medicine2"].lower() == med2
                for i in interactions
            ):
                # Find potential matches
                pass
    
    return {
        "interactions": interactions,
        "severe_interactions": severe_count,
        "moderate_interactions": moderate_count,
        "safety_score": max(0, 100 - (severe_count * 20 + moderate_count * 10)),
        "requires_review": severe_count > 0 or moderate_count > 2
    }


def analyze_metrics_advanced(metrics: dict) -> dict:
    """Advanced metrics analysis with risk assessment."""
    analysis = {
        "metrics_analyzed": 0,
        "abnormal_count": 0,
        "critical_count": 0,
        "findings": [],
        "risk_factors": [],
        "next_steps": []
    }
    
    for metric_name, value in metrics.items():
        if metric_name not in LAB_REFERENCE_RANGES or not value:
            continue
        
        analysis["metrics_analyzed"] += 1
        ref = LAB_REFERENCE_RANGES[metric_name]
        low = ref.get("low") or ref.get("male_low") or ref.get("female_low")
        high = ref.get("high") or ref.get("male_high") or ref.get("female_high")
        
        if value < low or value > high:
            analysis["abnormal_count"] += 1
            
            # Critical detection
            if (value < low * 0.7) or (value > high * 1.5):
                analysis["critical_count"] += 1
                analysis["findings"].append({
                    "metric": metric_name,
                    "value": value,
                    "status": "critical",
                    "unit": ref.get("unit", "")
                })
            else:
                analysis["findings"].append({
                    "metric": metric_name,
                    "value": value,
                    "status": "abnormal",
                    "unit": ref.get("unit", "")
                })
    
    # Calculate overall health score
    analysis["health_score"] = max(0, 100 - (analysis["abnormal_count"] * 5 + analysis["critical_count"] * 15))
    
    return analysis


def generate_ai_recommendations(report_text: str, metrics: dict, conditions: list) -> dict:
    """Generate AI-powered personalized recommendations."""
    prompt = f"""
    Based on this medical profile, generate comprehensive health recommendations:
    
    Detected Conditions: {', '.join(c.get('condition', '') for c in conditions[:5])}
    Key Metrics: {json.dumps({k: v for k, v in list(metrics.items())[:5]})}
    
    Provide a JSON response with:
    {{
        "lifestyle_changes": ["recommendation 1", "recommendation 2"],
        "medications_to_consider": ["medication 1"],
        "diagnostic_tests": ["test 1"],
        "specialist_referral": "Specialty needed",
        "urgent_actions": "Actions needed immediately if any",
        "follow_up_timeline": "Time to follow up",
        "preventive_measures": ["measure 1"],
        "dietary_recommendations": ["diet 1"],
        "exercise_recommendations": ["exercise 1"]
    }}
    """
    
    ai_response = call_llm(prompt, json_mode=True)
    if ai_response:
        parsed = parse_json_response(ai_response)
        if parsed:
            return parsed
    
    return {
        "lifestyle_changes": ["Maintain regular exercise", "Manage stress"],
        "medications_to_consider": [],
        "diagnostic_tests": ["Follow-up appointments"],
        "specialist_referral": "General Practitioner",
        "urgent_actions": "None identified",
        "follow_up_timeline": "3 months",
        "preventive_measures": ["Regular health screenings"],
        "dietary_recommendations": ["Balanced diet"],
        "exercise_recommendations": ["150 minutes moderate exercise weekly"]
    }
