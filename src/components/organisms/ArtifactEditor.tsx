import { useState, type ChangeEvent } from 'react'
import { Button } from '@/components/atoms/Button'
import { Input } from '@/components/atoms/Input'
import { Alert } from '@/components/molecules/Alert'
import { api, errorMessage } from '@/lib/api'
import type { Artifact } from '@/types'

interface ArtifactEditorProps {
  artifacts: Artifact[]
  onChange: (artifacts: Artifact[]) => void
}

export function ArtifactEditor({ artifacts, onChange }: ArtifactEditorProps) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const update = (index: number, patch: Partial<Artifact>) =>
    onChange(artifacts.map((item, i) => (i === index ? { ...item, ...patch } : item)))

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    setUploading(true)
    setError(null)
    try {
      const uploaded = await api.uploads.upload(file)
      onChange([...artifacts, { name: uploaded.name, url: uploaded.url }])
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setUploading(false)
      event.target.value = ''
    }
  }

  return (
    <fieldset className="list-field">
      <legend className="form-field__label">Artefatos</legend>
      {error && <Alert tone="error">{error}</Alert>}
      {artifacts.map((artifact, index) => (
        <div className="pair-field" key={index}>
          <Input
            aria-label={`Nome do artefato ${index + 1}`}
            placeholder="Nome"
            value={artifact.name}
            onChange={(event) => update(index, { name: event.target.value })}
          />
          <Input
            aria-label={`URL do artefato ${index + 1}`}
            placeholder="https://..."
            value={artifact.url}
            onChange={(event) => update(index, { url: event.target.value })}
          />
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Remover artefato ${index + 1}`}
            onClick={() => onChange(artifacts.filter((_, i) => i !== index))}
          >
            ✕
          </Button>
        </div>
      ))}
      {artifacts.length === 0 && <p className="list-field__empty">Nenhum artefato cadastrado.</p>}
      <div className="list-field__actions">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onChange([...artifacts, { name: '', url: '' }])}
        >
          + Adicionar artefato
        </Button>
        <label className="file-button">
          {uploading ? 'Enviando...' : 'Enviar arquivo'}
          <input
            type="file"
            aria-label="Enviar arquivo como artefato"
            onChange={handleUpload}
            disabled={uploading}
          />
        </label>
      </div>
      <p className="form-field__hint">
        Envie um arquivo para hospedá-lo na API ou informe uma URL externa manualmente.
      </p>
    </fieldset>
  )
}
