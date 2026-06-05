import { Download, Mail, MessageSquare } from 'lucide-react'
import toast from 'react-hot-toast'

export default function SharePrintBar({ results }) {
  const shareEmail = () => {
    const subject = encodeURIComponent('MediSense AI - My Health Summary')
    const body = encodeURIComponent(
      results?.simplified?.summary || 'See my MediSense health summary.'
    )
    window.location.href = `mailto:?subject=${subject}&body=${body}`
  }

  const buildReportHtml = () => {
    const title = results?.name || 'MediSense Health Summary'
    const createdAt = results?.createdAt ? new Date(results.createdAt).toLocaleString() : new Date().toLocaleString()
    const summary = (results?.simplified?.summary || 'No summary available.').replace(/\n/g, '<br/>')
    const conditions = results?.detectedConditions?.length
      ? results.detectedConditions
      : (results?.simplified?.detected_conditions || results?.simplified?.detectedConditions || [])
    const detectedConditions = conditions.length
      ? conditions.map((condition) => `<li>${condition}</li>`).join('')
      : '<li>None reported</li>'
    const recs = results?.recommendations?.length
      ? results.recommendations
      : (results?.simplified?.recommendations || [])
    const recommendations = recs.length
      ? recs.map((recommendation) => `<li>${recommendation}</li>`).join('')
      : '<li>No recommendations available</li>'
    const metrics = (results?.simplified?.sections || [])
      .flatMap((section) => section.items || [])
      .map((item) => `
        <tr>
          <td>${item.term}</td>
          <td>${item.value || '—'}</td>
          <td>${item.status === 'normal' ? 'Normal' : item.status === 'abnormal' ? 'Needs attention' : 'Review'}</td>
          <td>${item.plain || 'No additional details'}</td>
        </tr>
      `)
      .join('')

    return `<!doctype html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>${title}</title>
          <style>
            body { margin: 0; padding: 0; font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f8fafc; color: #0f172a; }
            .page { width: 100%; max-width: 900px; margin: 32px auto; background: #ffffff; box-shadow: 0 32px 80px rgba(15, 23, 42, 0.12); border-radius: 24px; overflow: hidden; }
            .hero { padding: 40px; background: linear-gradient(135deg, #0ea5e9 0%, #38bdf8 100%); color: #ffffff; }
            .hero h1 { margin: 0 0 8px; font-size: 2.2rem; letter-spacing: -0.03em; }
            .hero p { margin: 0; opacity: 0.9; max-width: 620px; line-height: 1.7; }
            .meta { display: flex; flex-wrap: wrap; gap: 16px; margin-top: 24px; font-size: 0.95rem; opacity: 0.9; }
            .section { padding: 32px 40px; border-bottom: 1px solid #e2e8f0; }
            .section:last-child { border-bottom: none; }
            .section-title { font-size: 1.15rem; font-weight: 700; color: #0f172a; margin-bottom: 18px; }
            .summary { font-size: 1rem; line-height: 1.8; color: #334155; background: #f8fafc; border-left: 4px solid #38bdf8; padding: 20px 24px; border-radius: 16px; }
            .grid { display: grid; gap: 18px; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); }
            .panel { padding: 18px 22px; border-radius: 18px; background: #f8fafc; border: 1px solid #e2e8f0; }
            .panel h3 { margin: 0 0 10px; font-size: 0.95rem; color: #0f172a; }
            .panel ul { margin: 0; padding-left: 18px; color: #334155; line-height: 1.8; }
            .report-table { width: 100%; border-collapse: collapse; margin-top: 16px; }
            .report-table th, .report-table td { border: 1px solid #e2e8f0; padding: 14px 16px; text-align: left; vertical-align: top; }
            .report-table th { background: #f8fafc; color: #0f172a; font-weight: 700; }
            .badge { display: inline-flex; align-items: center; gap: 8px; padding: 8px 14px; border-radius: 999px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em; font-size: 0.75rem; }
            .badge-normal { background: #ecfeff; color: #047481; }
            .badge-attention { background: #fef2f2; color: #991b1b; }
            .footer { padding: 24px 40px 40px; font-size: 0.88rem; color: #64748b; text-align: center; }
            @media print {
              body { background: #fff; }
              .page { box-shadow: none; margin: 0; border-radius: 0; }
              .no-print { display: none !important; }
            }
          </style>
        </head>
        <body>
          <div class="page">
            <div class="hero">
              <h1>${title}</h1>
              <p>Your MediSense AI-generated health summary report with actionable insights and clinical findings.</p>
              <div class="meta">
                <span>Generated on ${createdAt}</span>
                <span>${conditions.length ? conditions.length + ' highlighted conditions' : 'No detected conditions'}</span>
                <span>${recs.length ? recs.length + ' recommendations' : 'No recommendations yet'}</span>
              </div>
            </div>

            <div class="section">
              <div class="section-title">Executive Summary</div>
              <div class="summary">${summary}</div>
            </div>

            <div class="section">
              <div class="section-title">Detected Conditions</div>
              <div class="panel">
                <ul>${detectedConditions}</ul>
              </div>
            </div>

            <div class="section">
              <div class="section-title">Metrics & Observation Details</div>
              <table class="report-table">
                <thead>
                  <tr>
                    <th>Metric</th>
                    <th>Value</th>
                    <th>Status</th>
                    <th>Explanation</th>
                  </tr>
                </thead>
                <tbody>
                  ${metrics || '<tr><td colspan="4" style="text-align:center; color:#64748b;">No detailed metrics available</td></tr>'}
                </tbody>
              </table>
            </div>

            <div class="section">
              <div class="section-title">AI Recommendations</div>
              <div class="panel">
                <ul>${recommendations}</ul>
              </div>
            </div>

            <div class="footer">
              <p>This report is generated by MediSense AI. Use it as a digital health summary for medical review, but consult a healthcare professional for clinical decisions.</p>
            </div>
          </div>
        </body>
      </html>`
  }

  const downloadReport = () => {
    const html = buildReportHtml()
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${results?.name?.replace(/\s+/g, '_') || 'MediSense_Health_Summary'}.html`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    toast.success('Summary downloaded')
  }

  const shareSms = () => {
    const text = encodeURIComponent(
      `MediSense: ${results?.simplified?.summary?.slice(0, 120) || 'Health update'}...`
    )
    window.location.href = `sms:?body=${text}`
  }

  return (
    <div className="no-print flex flex-wrap gap-2">
      <button type="button" onClick={downloadReport} className="btn-secondary text-sm">
        <Download className="h-4 w-4" />
        Download Summary
      </button>
      <button type="button" onClick={shareEmail} className="btn-secondary text-sm">
        <Mail className="h-4 w-4" />
        Email
      </button>
      <button type="button" onClick={shareSms} className="btn-secondary text-sm">
        <MessageSquare className="h-4 w-4" />
        SMS
      </button>
    </div>
  )
}
