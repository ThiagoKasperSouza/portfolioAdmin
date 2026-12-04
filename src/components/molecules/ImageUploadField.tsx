import { useState, type ChangeEvent } from 'react'
import { errorMessage } from '@/lib/api'

interface ImageUploadFieldProps {
  label: string
  value: string | null
  onUpload: (file: File) => Promise<void>
  hint?: string
}

export function ImageUploadField({ label, value, onUpload, hint }: ImageUploadFieldProps) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    setBusy(true)
    setError(null)
    try {
      await onUpload(file)
    } catch (uploadError) {
      setError(errorMessage(uploadError))
    } finally {
      setBusy(false)
      event.target.value = ''
    }
  }

  return (
    <div className="image-upload">
      <span className="form-field__label">{label}</span>
      <div className="image-upload__body">
        {value ? (
          <img className="image-upload__preview" src={value} alt={`Prévia de ${label.toLowerCase()}`} />
        ) : (
          <div className="image-upload__empty">Nenhuma imagem enviada</div>
        )}
        <div className="image-upload__control">
          <input
            type="file"
            accept="image/*"
            aria-label={`Selecionar ${label.toLowerCase()}`}
            onChange={handleChange}
            disabled={busy}
          />
          {busy && <span className="image-upload__busy">Enviando...</span>}
          {hint && <p className="form-field__hint">{hint}</p>}
          {error && (
            <p className="form-field__error" role="alert">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
