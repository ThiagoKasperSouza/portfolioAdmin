import { useState, type FormEvent } from 'react'
import { Button } from '@/components/atoms/Button'
import { Input, Textarea } from '@/components/atoms/Input'
import { Alert } from '@/components/molecules/Alert'
import { FormField } from '@/components/molecules/FormField'
import { ImageUploadField } from '@/components/molecules/ImageUploadField'
import { StringListField } from '@/components/molecules/StringListField'
import { api, errorMessage } from '@/lib/api'
import type { About, AboutInput, Activity, Stat } from '@/types'

export function AboutForm({ about }: { about: About }) {
  const [form, setForm] = useState<AboutInput>({
    description: about.description,
    trajectory: about.trajectory,
    skills: about.skills,
    activities: about.activities,
    stats: about.stats,
  })
  const [portraitUrl, setPortraitUrl] = useState(about.portraitUrl)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const setList = (key: 'trajectory' | 'skills', values: string[]) =>
    setForm((current) => ({ ...current, [key]: values }))

  const updateActivity = (index: number, patch: Partial<Activity>) =>
    setForm((current) => ({
      ...current,
      activities: current.activities.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    }))

  const updateStat = (index: number, patch: Partial<Stat>) =>
    setForm((current) => ({
      ...current,
      stats: current.stats.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    }))

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    setError(null)
    setMessage(null)
    try {
      const updated = await api.about.update(form)
      setPortraitUrl(updated.portraitUrl)
      setMessage('Informações salvas com sucesso.')
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="stack" onSubmit={handleSubmit}>
      {error && <Alert tone="error">{error}</Alert>}
      {message && <Alert tone="success">{message}</Alert>}

      <section className="form-section">
        <h2 className="form-section__title">Apresentação</h2>
        <FormField label="Descrição" htmlFor="about-description" required>
          <Textarea
            id="about-description"
            rows={5}
            value={form.description}
            onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
            required
          />
        </FormField>
        <StringListField
          label="Trajetória"
          values={form.trajectory}
          onChange={(values) => setList('trajectory', values)}
          multiline
          placeholder="Descreva uma etapa da sua trajetória"
        />
        <StringListField
          label="Skills"
          values={form.skills}
          onChange={(values) => setList('skills', values)}
          placeholder="Ex.: React"
        />
      </section>

      <section className="form-section">
        <h2 className="form-section__title">Atividades</h2>
        {form.activities.map((activity, index) => (
          <div className="pair-field" key={index}>
            <Input
              aria-label={`Título da atividade ${index + 1}`}
              placeholder="Título"
              value={activity.title}
              onChange={(event) => updateActivity(index, { title: event.target.value })}
            />
            <Input
              aria-label={`Descrição da atividade ${index + 1}`}
              placeholder="Descrição"
              value={activity.description}
              onChange={(event) => updateActivity(index, { description: event.target.value })}
            />
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Remover atividade ${index + 1}`}
              onClick={() =>
                setForm((current) => ({
                  ...current,
                  activities: current.activities.filter((_, i) => i !== index),
                }))
              }
            >
              ✕
            </Button>
          </div>
        ))}
        <Button
          variant="secondary"
          size="sm"
          onClick={() =>
            setForm((current) => ({
              ...current,
              activities: [...current.activities, { title: '', description: '' }],
            }))
          }
        >
          + Adicionar atividade
        </Button>
      </section>

      <section className="form-section">
        <h2 className="form-section__title">Indicadores</h2>
        {form.stats.map((stat, index) => (
          <div className="pair-field" key={index}>
            <Input
              aria-label={`Valor do indicador ${index + 1}`}
              placeholder="Ex.: 03"
              value={stat.value}
              onChange={(event) => updateStat(index, { value: event.target.value })}
            />
            <Input
              aria-label={`Rótulo do indicador ${index + 1}`}
              placeholder="Ex.: Anos de experiência"
              value={stat.label}
              onChange={(event) => updateStat(index, { label: event.target.value })}
            />
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Remover indicador ${index + 1}`}
              onClick={() =>
                setForm((current) => ({
                  ...current,
                  stats: current.stats.filter((_, i) => i !== index),
                }))
              }
            >
              ✕
            </Button>
          </div>
        ))}
        <Button
          variant="secondary"
          size="sm"
          onClick={() =>
            setForm((current) => ({
              ...current,
              stats: [...current.stats, { value: '', label: '' }],
            }))
          }
        >
          + Adicionar indicador
        </Button>
      </section>

      <section className="form-section">
        <h2 className="form-section__title">Imagem</h2>
        <ImageUploadField
          label="Retrato"
          value={portraitUrl}
          onUpload={async (file) => {
            const updated = await api.about.setPortrait(file)
            setPortraitUrl(updated.portraitUrl)
          }}
          hint="Formatos de imagem até 5 MB."
        />
      </section>

      <div className="form-actions">
        <Button type="submit" loading={saving}>
          Salvar alterações
        </Button>
      </div>
    </form>
  )
}
