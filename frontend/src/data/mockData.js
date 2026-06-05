export const SAMPLE_CBC_REPORT = `COMPLETE BLOOD COUNT (CBC)
Date: 2025-05-12
Patient: Demo User

Hemoglobin (Hb): 11.2 g/dL (Ref: 12.0-16.0) - LOW
WBC: 7.8 x10^9/L (Ref: 4.0-11.0) - Normal
Platelets: 245 x10^9/L (Ref: 150-400) - Normal
RBC: 4.1 x10^12/L (Ref: 4.5-5.5) - LOW
Hematocrit: 34% (Ref: 36-46%) - LOW

Impression: Mild anemia, otherwise stable counts.`

export const SAMPLE_LIPID_REPORT = `LIPID PROFILE
Date: 2025-05-12

Total Cholesterol: 218 mg/dL (Ref: <200) - HIGH
Triglycerides: 165 mg/dL (Ref: <150) - BORDERLINE HIGH
HDL: 42 mg/dL (Ref: >40 men) - Normal
LDL: 142 mg/dL (Ref: <100 optimal) - HIGH
VLDL: 28 mg/dL

Recommendation: Lifestyle modification, consider statin per physician.`

export const SAMPLE_PRESCRIPTION = `Dr. Sarah Chen, MD
Rx Date: 05/10/2025

1. Metformin 500mg - Take 1 tablet twice daily with meals - 90 days
2. Lisinopril 10mg - Take 1 tablet every morning - 30 days - Avoid potassium supplements
3. Atorvastatin 20mg - Take 1 tablet at bedtime - 30 days
4. Amoxicillin 500mg - Take 1 capsule three times daily for 7 days - Complete full course`

export const MOCK_MEDICINES = [
  {
    name: 'Metformin',
    dosage: '500 mg',
    frequency: 'Twice daily',
    duration: '90 days',
    warnings: ['Take with food', 'May cause stomach upset initially'],
    missedDose: 'Take with next meal unless almost time for next dose; do not double.',
  },
  {
    name: 'Lisinopril',
    dosage: '10 mg',
    frequency: 'Once daily (morning)',
    duration: '30 days',
    warnings: ['Avoid alcohol', 'Rise slowly to prevent dizziness'],
    missedDose: 'Take when remembered same day; skip if near next dose.',
  },
  {
    name: 'Atorvastatin',
    dosage: '20 mg',
    frequency: 'Once daily at bedtime',
    duration: '30 days',
    warnings: ['Avoid grapefruit juice'],
    missedDose: 'Take at next bedtime; do not take extra.',
  },
  {
    name: 'Amoxicillin',
    dosage: '500 mg',
    frequency: 'Three times daily',
    duration: '7 days',
    warnings: ['Take with food if upset stomach', 'Complete full antibiotic course'],
    missedDose: 'Take as soon as possible; space doses evenly.',
  },
]

export const MOCK_INTERACTIONS = [
  {
    medicine1: 'Warfarin',
    medicine2: 'Aspirin',
    severity: 'Severe',
    mechanism: 'Both affect blood clotting; combined use increases bleeding risk significantly.',
    alternatives: ['Use acetaminophen for pain if approved by doctor', 'Separate anticoagulant management'],
    emergency: true,
  },
  {
    medicine1: 'Lisinopril',
    medicine2: 'Spironolactone',
    severity: 'Moderate',
    mechanism: 'Both can raise potassium; together may cause hyperkalemia.',
    alternatives: ['Monitor potassium levels', 'Physician may adjust diuretic choice'],
    emergency: false,
  },
  {
    medicine1: 'Metformin',
    medicine2: 'Contrast dye (imaging)',
    severity: 'Moderate',
    mechanism: 'Risk of lactic acidosis with certain contrast procedures.',
    alternatives: ['Hold metformin per hospital protocol before scan'],
    emergency: false,
  },
]

export const MOCK_SIMPLIFIED_REPORT = {
  summary:
    'Your blood test shows mild anemia (lower red blood cells and hemoglobin) but your white blood cells and platelets look healthy. Your cholesterol is a bit high and LDL needs attention.',
  sections: [
    {
      title: 'Blood Cells',
      emoji: '🩸',
      items: [
        { term: 'Hemoglobin', value: '11.2 g/dL', status: 'abnormal', plain: 'Oxygen-carrying protein in blood — slightly low (anemia).' },
        { term: 'WBC', value: '7.8', status: 'normal', plain: 'Infection-fighting cells — within normal range.' },
        { term: 'Platelets', value: '245', status: 'normal', plain: 'Help clotting — normal.' },
      ],
    },
    {
      title: 'Heart & Metabolism',
      emoji: '❤️',
      items: [
        { term: 'Total Cholesterol', value: '218 mg/dL', status: 'abnormal', plain: 'Higher than ideal; discuss diet and medication with your doctor.' },
        { term: 'LDL', value: '142 mg/dL', status: 'abnormal', plain: '“Bad” cholesterol — elevated; lifestyle changes often recommended.' },
        { term: 'HDL', value: '42 mg/dL', status: 'normal', plain: '“Good” cholesterol — acceptable.' },
      ],
    },
  ],
}

export const SUGGESTED_CHAT_QUESTIONS = [
  'What does this result mean?',
  'When should I see a doctor?',
  'Are my cholesterol levels dangerous?',
  'What foods help lower LDL?',
  'Can I take these medicines together?',
]

export const DEFAULT_STATS = {
  reportsAnalyzed: 0,
  medsIdentified: 0,
  interactionsDetected: 0,
  safetyScore: 100,
}

export const WEEKLY_EMAIL_PREVIEW = {
  subject: 'Your MediSense Weekly Health Summary',
  body: `Hi Demo User,

This week you analyzed 2 reports and reviewed 4 medications.
Safety score: 82/100 — 1 moderate interaction flagged (Lisinopril + Spironolactone).

Highlights:
• Hemoglobin remains slightly low — continue iron-rich diet
• LDL improved from last month
• All prescription doses on schedule

Stay well,
MediSense AI`,
}
