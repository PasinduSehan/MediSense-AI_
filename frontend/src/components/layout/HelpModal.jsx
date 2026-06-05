import { X } from 'lucide-react'

export default function HelpModal({ open, onClose }) {
  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="help-title"
      onClick={onClose}
    >
      <div
        className="glass-card max-h-[85vh] w-full max-w-lg overflow-y-auto p-6 animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between">
          <h2 id="help-title" className="text-xl font-bold text-slate-800 dark:text-white">
            How MediSense AI Works
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-touch min-w-touch rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-700"
            aria-label="Close help"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <ol className="list-decimal space-y-3 pl-5 text-slate-600 dark:text-slate-300">
          <li>Upload a medical report or prescription (drag-drop, file, or camera).</li>
          <li>AI extracts text via OCR and simplifies it in plain language.</li>
          <li>Review drug interactions, schedules, and safety score.</li>
          <li>Ask the health assistant context-aware questions.</li>
        </ol>
        <p className="mt-4 text-sm text-medical-amber">
          Not a substitute for professional medical advice. Always consult your healthcare provider.
        </p>
      </div>
    </div>
  )
}
