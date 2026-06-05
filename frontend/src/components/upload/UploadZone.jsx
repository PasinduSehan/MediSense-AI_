import { useCallback, useRef, useState, useEffect } from 'react'
import { Camera, FileImage, RotateCw, Upload, X } from 'lucide-react'

const ACCEPT = 'image/jpeg,image/png,application/pdf,.jpg,.jpeg,.png,.pdf'

export default function UploadZone({
  title,
  description,
  icon: Icon = FileImage,
  accent = 'blue',
  onProcess,
  processing,
  processingLabel = 'AI Analyzing...',
  onProcessingComplete = null,
}) {
  const [dragOver, setDragOver] = useState(false)
  const [preview, setPreview] = useState(null)
  const [file, setFile] = useState(null)
  const [rotation, setRotation] = useState(0)
  const inputRef = useRef(null)
  const cameraRef = useRef(null)

  const clearPreview = useCallback(() => {
    if (preview) URL.revokeObjectURL(preview)
    setPreview(null)
    setFile(null)
    setRotation(0)
  }, [preview])

  // Auto-clear file when processing completes
  useEffect(() => {
    if (!processing && file) {
      // Give a brief moment to show completion state
      const timer = setTimeout(() => {
        clearPreview()
        onProcessingComplete?.()
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [processing, file, clearPreview, onProcessingComplete])

  const accentRing = accent === 'teal' ? 'border-medical-teal' : 'border-medical-blue'
  const accentBg = accent === 'teal' ? 'bg-medical-teal' : 'bg-medical-blue'

  const handleFile = useCallback((f) => {
    if (!f) return
    setFile(f)
    if (f.type.startsWith('image/')) {
      const url = URL.createObjectURL(f)
      setPreview(url)
    } else {
      setPreview(null)
    }
  }, [])

  const onDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    const f = e.dataTransfer.files?.[0]
    handleFile(f)
  }

  const submit = async () => {
    if (!file) {
      console.error('No file selected for processing')
      return
    }
    console.log('Processing file:', file.name)
    await onProcess(file)
    // Callback will be called by parent after processing completes
  }

  return (
    <article className="glass-panel-hover flex flex-col p-6 animate-fade-in">
      <div className="mb-4 flex items-center gap-3">
        <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${accentBg} text-white`}>
          <Icon className="h-6 w-6" aria-hidden />
        </span>
        <div>
          <h3 className="text-lg font-semibold text-slate-800 dark:text-white">{title}</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">{description}</p>
        </div>
      </div>

      {!file ? (
        <div
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className={`flex min-h-[180px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 transition ${
            dragOver ? 'drag-active' : `border-slate-300 dark:border-slate-600 ${accentRing}/30`
          }`}
          aria-label={`Upload zone for ${title}`}
        >
          <Upload className="mb-3 h-10 w-10 text-slate-400" />
          <p className="font-medium text-slate-600 dark:text-slate-300">Drag & drop JPG, PNG, or PDF</p>
          <p className="mt-1 text-sm text-slate-400">or tap to browse</p>
        </div>
      ) : (
        <div className="space-y-4">
          {preview ? (
            <div className="relative overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-800">
              <img
                src={preview}
                alt="Upload preview"
                className="max-h-48 w-full object-contain transition-transform"
                style={{ transform: `rotate(${rotation}deg)` }}
              />
              <div className="absolute right-2 top-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  className="rounded-lg bg-white/90 p-2 shadow dark:bg-slate-700"
                  aria-label="Rotate image"
                >
                  <RotateCw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={clearPreview}
                  className="rounded-lg bg-white/90 p-2 shadow dark:bg-slate-700"
                  aria-label="Remove file"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : (
            <p className="rounded-xl bg-slate-100 px-4 py-3 text-sm dark:bg-slate-800">
              PDF ready: <strong>{file.name}</strong>
            </p>
          )}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => cameraRef.current?.click()}
          className="btn-secondary flex-1 sm:flex-none"
        >
          <Camera className="h-4 w-4" />
          Camera
        </button>
        <button
          type="button"
          disabled={!file || processing}
          onClick={submit}
          className={`btn-primary flex-1 ${!file ? 'opacity-50' : ''}`}
        >
          {processing ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              {processingLabel}
            </>
          ) : (
            <>Analyze</>
          )}
        </button>
      </div>
    </article>
  )
}
