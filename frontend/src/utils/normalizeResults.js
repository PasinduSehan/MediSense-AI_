/**
 * Normalizes and merges analysis results from multiple API sources
 * so all result tabs receive consistent, complete data.
 */

export function normalizeInteraction(ix) {
  if (!ix || typeof ix !== 'object') return null
  const medicine1 = ix.medicine1 || ix.drug1 || ix.med1 || 'Unknown'
  const medicine2 = ix.medicine2 || ix.drug2 || ix.med2 || 'Unknown'
  return {
    medicine1,
    medicine2,
    severity: ix.severity || 'Mild',
    mechanism: ix.mechanism || ix.recommendation || ix.description || 'Interaction detected between these medications.',
    alternatives: ix.alternatives || (ix.recommendation ? [ix.recommendation] : []),
    emergency: Boolean(ix.emergency || ix.severity === 'Severe'),
    riskPercentage: ix.riskPercentage,
  }
}

export function normalizeInteractions(list = []) {
  const seen = new Set()
  const normalized = []
  for (const ix of list) {
    const n = normalizeInteraction(ix)
    if (!n) continue
    const key = [n.medicine1.toLowerCase(), n.medicine2.toLowerCase()].sort().join('|')
    if (seen.has(key)) continue
    seen.add(key)
    normalized.push(n)
  }
  return normalized
}

export function collectMedicineNames(sources = []) {
  const names = new Set()
  for (const source of sources) {
    if (!source) continue
    if (Array.isArray(source)) {
      source.forEach((item) => {
        if (typeof item === 'string') names.add(item)
        else if (item?.name) names.add(item.name)
      })
    }
  }
  return [...names]
}

export function flattenRecommendations(simplified, advanced) {
  const recs = []

  const simpleRecs = simplified?.recommendations || simplified?.recommendation || []
  if (Array.isArray(simpleRecs)) recs.push(...simpleRecs)
  else if (typeof simpleRecs === 'string') recs.push(simpleRecs)

  const advRecs = advanced?.recommendations
  if (advRecs && typeof advRecs === 'object' && !Array.isArray(advRecs)) {
    if (advRecs.immediate?.length) recs.push(...advRecs.immediate.map((r) => `Immediate: ${r}`))
    if (advRecs.diet?.length) recs.push(...advRecs.diet.map((r) => `Diet: ${r}`))
    if (advRecs.exercise?.length) recs.push(...advRecs.exercise.map((r) => `Exercise: ${r}`))
    if (advRecs.lifestyle?.length) recs.push(...advRecs.lifestyle.map((r) => `Lifestyle: ${r}`))
    if (advRecs.followUp?.length) recs.push(...advRecs.followUp.map((r) => `Follow-up: ${r}`))
    if (advRecs.testsDue?.length) recs.push(...advRecs.testsDue.map((r) => `Tests: ${r}`))
    if (advRecs.emergencyWarnings?.length) recs.push(...advRecs.emergencyWarnings.map((r) => `⚠️ ${r}`))
  } else if (Array.isArray(advRecs)) {
    recs.push(...advRecs)
  }

  return [...new Set(recs.filter(Boolean))]
}

export function buildResultsPayload({
  simplified = null,
  prescription = null,
  advanced = null,
  interactions = [],
  name = null,
  createdAt = null,
  riskLevel = null,
  existing = null,
}) {
  const prev = existing || {}

  const medicineNames = collectMedicineNames([
    simplified?.medicines,
    prescription?.medicines,
    advanced?.medications,
    prev.simplified?.medicines,
    prev.prescription?.medicines,
  ])

  const detectedConditions = [
    ...(simplified?.detected_conditions || simplified?.detectedConditions || []),
    ...(advanced?.conditions || []),
    ...(prev.detectedConditions || []),
  ]

  const allInteractions = normalizeInteractions([
    ...(interactions || []),
    ...(prescription?.interactions || []),
    ...(advanced?.interactions || []),
    ...(prev.interactions || []),
  ])

  const recommendations = flattenRecommendations(simplified || prev.simplified, advanced || prev.advanced)

  return {
    simplified: simplified || prev.simplified || null,
    prescription: prescription || prev.prescription || null,
    advanced: advanced || prev.advanced || null,
    interactions: allInteractions,
    medicines: medicineNames,
    detectedConditions: [...new Set(detectedConditions.filter(Boolean))],
    recommendations: recommendations.length ? recommendations : (prev.recommendations || []),
    name: name || prev.name || null,
    createdAt: createdAt || prev.createdAt || new Date().toISOString(),
    riskLevel: riskLevel || simplified?.risk_level || simplified?.riskLevel || prev.riskLevel || 'low',
    chatContext: {
      hasReport: Boolean(simplified || prev.simplified),
      hasRx: Boolean(prescription || prev.prescription),
      reportName: simplified ? name : prev.chatContext?.reportName,
      prescriptionName: prescription ? name : prev.chatContext?.prescriptionName,
      medicines: medicineNames,
      conditions: [...new Set(detectedConditions.filter(Boolean))],
    },
  }
}
