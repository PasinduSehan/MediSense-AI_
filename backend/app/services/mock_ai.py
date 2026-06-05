MOCK_SIMPLIFIED = {
    "summary": "Your blood test shows mild anemia but healthy white cells and platelets. Cholesterol and LDL are elevated.",
    "sections": [
        {
            "title": "Blood Cells",
            "emoji": "🩸",
            "items": [
                {"term": "Hemoglobin", "value": "11.2 g/dL", "status": "abnormal", "plain": "Oxygen carrier — slightly low."},
                {"term": "WBC", "value": "7.8", "status": "normal", "plain": "Infection fighters — normal."},
                {"term": "Platelets", "value": "245", "status": "normal", "plain": "Clotting cells — normal."},
            ],
        },
        {
            "title": "Lipid Profile",
            "emoji": "❤️",
            "items": [
                {"term": "Total Cholesterol", "value": "218 mg/dL", "status": "abnormal", "plain": "Cholesterol is elevated above healthy levels."},
                {"term": "LDL", "value": "142 mg/dL", "status": "abnormal", "plain": "Bad cholesterol is elevated."},
                {"term": "HDL", "value": "42 mg/dL", "status": "normal", "plain": "Good cholesterol is at a healthy level."},
            ],
        }
    ],
    "detected_conditions": ["Mild anemia", "High cholesterol", "Elevated LDL"],
    "medicines": ["Iron supplement", "Statin", "Aspirin"],
    "recommendations": ["Increase iron-rich foods", "Limit saturated fats", "Regular exercise", "Follow-up labs in 8 weeks"],
    "risk_level": "moderate",
    "metrics": {
        "systolic": 120,
        "diastolic": 80,
        "bloodSugar": 95,
        "cholesterol": 218,
        "ldl": 142,
        "hdl": 42,
        "bmi": None,
        "heartRate": 72
    }
}

MOCK_MEDICINES = [
    {"name": "Metformin", "dosage": "500 mg", "frequency": "Twice daily", "duration": "90 days",
     "warnings": ["Take with food"], "missedDose": "Take with next meal; do not double."},
    {"name": "Lisinopril", "dosage": "10 mg", "frequency": "Once daily", "duration": "30 days",
     "warnings": ["Avoid alcohol"], "missedDose": "Take when remembered same day."},
    {"name": "Atorvastatin", "dosage": "20 mg", "frequency": "At bedtime", "duration": "30 days",
     "warnings": ["Avoid grapefruit"], "missedDose": "Take at next bedtime."},
    {"name": "Amoxicillin", "dosage": "500 mg", "frequency": "Three times daily", "duration": "7 days",
     "warnings": ["Complete full course"], "missedDose": "Take ASAP; space doses."},
]

MOCK_INTERACTIONS = [
    {"medicine1": "Warfarin", "medicine2": "Aspirin", "severity": "Severe",
     "mechanism": "Increased bleeding risk.", "alternatives": ["Acetaminophen if approved"], "emergency": True},
    {"medicine1": "Lisinopril", "medicine2": "Spironolactone", "severity": "Moderate",
     "mechanism": "Risk of high potassium.", "alternatives": ["Monitor potassium"], "emergency": False},
]

SAMPLE_CBC = """Hemoglobin: 11.2 g/dL LOW
WBC: 7.8 Normal
Platelets: 245 Normal"""


def mock_ocr(filename: str) -> tuple[str, float]:
    lower = (filename or "").lower()
    if "lipid" in lower:
        return "Total Cholesterol: 218 HIGH\nLDL: 142 HIGH", 0.9
    if "rx" in lower or "prescription" in lower:
        return "Metformin 500mg BID\nLisinopril 10mg daily", 0.88
    return SAMPLE_CBC, 0.92


def mock_simplify(text: str) -> dict:
    return MOCK_SIMPLIFIED


def mock_parse_prescription(text: str) -> dict:
    schedule = [{"id": i, "name": m["name"], "slots": ["08:00", "20:00"] if "Twice" in m["frequency"] else ["08:00"]}
                for i, m in enumerate(MOCK_MEDICINES)]
    return {
        "medicines": MOCK_MEDICINES,
        "schedule": schedule,
        "interactions": MOCK_INTERACTIONS,
        "safetyScore": 82,
        "original": text or "demo",
    }


def mock_interactions(medicines: list[str]) -> list[dict]:
    return MOCK_INTERACTIONS


def mock_chat(message: str, context: dict) -> str:
    lower = message.lower()
    if "doctor" in lower:
        return "Seek urgent care for chest pain or severe symptoms. Routine follow-up in 2–4 weeks for mild findings."
    if "mean" in lower:
        return "Your demo report suggests mild anemia and elevated LDL. Discuss with your clinician."
    return "MediSense educational assistant — not a diagnosis. Ask about labs, meds, or follow-up."
