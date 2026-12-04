import { useState, type FormEvent } from 'react'
import { Button } from '@/components/atoms/Button'
import { Checkbox } from '@/components/atoms/Checkbox'
import { Input, Select, Textarea } from '@/components/atoms/Input'
import { Alert } from '@/components/molecules/Alert'
import { FormField } from '@/components/molecules/FormField'
import { ImageUploadField } from '@/components/molecules/ImageUploadField'
import { ArtifactEditor } from './ArtifactEditor'
import { api, errorMessage } from '@/lib/api'
import type { Category, Project, ProjectInput } from '@/types'

interface ProjectFormProps {
  categories: Category[]
  project?: Project
  onSubmit: (input: ProjectInput) => Promise<void>
  onCancel: () => void
  submitting?: boolean
}

export function ProjectForm({
  categories,
  project,
  onSubmit,
  onCancel,
  submitting = false,
}: ProjectFormProps) {
  const [form, setForm] = useState<ProjectInput>({
    name: project?.name ?? '',
    categoryId: project?.categoryId ?? categories[0]?.id ?? '',
    tag: project?.tag ?? '',
    description: project?.description ?? '',
    artifacts: project?.artifacts ?? [],
    year: project?.year ?? '',
    role: project?.role ?? '',
    repositoryUrl: project?.repositoryUrl ?? '',
    order: project?.order ?? 0,
    published: project?.published ?? false,
  })
  const [coverUrl, setCoverUrl] = useState(project?.coverUrl ?? null)
  const [error, setError] = useState<string | null>(null)

  const patch = <K extends keyof ProjectInput>(key: K, value: ProjectInput[K]) =>
    setForm((current) => ({ ...current, [key]: value }))

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    try {
      await onSubmit(form)
    } catch (caught) {
      setError(errorMessage(caught))
    }
  }

  return (
    <form className="stack" onSubmit={handleSubmit}>
      {error && <Alert tone="error">{error}</Alert>}

      <section className="form-section">
        <h2 className="form-section__title">Detalhes do projeto</h2>
        <FormField label="Nome" htmlFor="project-name" required>
          <Input
            id="project-name"
            value={form.name}
            onChange={(event) => patch('name', event.target.value)}
            required
          />
        </FormField>
        <div className="form-grid">
          <FormField label="Categoria" htmlFor="project-category" required>
            <Select
              id="project-category"
              value={form.categoryId}
              onChange={(event) => patch('categoryId', event.target.value)}
              required
            >
              <option value="">Selecione uma categoria</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Tag" htmlFor="project-tag" required>
            <Input
              id="project-tag"
              value={form.tag}
              onChange={(event) => patch('tag', event.target.value)}
              required
            />
          </FormField>
          <FormField label="Ano" htmlFor="project-year" required>
            <Input
              id="project-year"
              value={form.year}
              onChange={(event) => patch('year', event.target.value)}
              required
            />
          </FormField>
          <FormField label="Função" htmlFor="project-role" required>
            <Input
              id="project-role"
              value={form.role}
              onChange={(event) => patch('role', event.target.value)}
              required
            />
          </FormField>
        </div>
        <FormField label="Descrição" htmlFor="project-description" required>
          <Textarea
            id="project-description"
            rows={5}
            value={form.description}
            onChange={(event) => patch('description', event.target.value)}
            required
          />
        </FormField>
        <FormField label="URL do repositório" htmlFor="project-repository">
          <Input
            id="project-repository"
            type="url"
            value={form.repositoryUrl ?? ''}
            onChange={(event) => patch('repositoryUrl', event.target.value)}
            placeholder="https://github.com/..."
          />
        </FormField>
        <FormField label="Ordem" htmlFor="project-order" hint="Menor valor aparece primeiro.">
          <Input
            id="project-order"
            type="number"
            min={0}
            value={form.order ?? 0}
            onChange={(event) => patch('order', Number(event.target.value))}
          />
        </FormField>
        <Checkbox
          label="Projeto publicado"
          checked={form.published ?? false}
          onChange={(event) => patch('published', event.target.checked)}
        />
      </section>

      <section className="form-section">
        <ArtifactEditor artifacts={form.artifacts} onChange={(artifacts) => patch('artifacts', artifacts)} />
      </section>

      <section className="form-section">
        <h2 className="form-section__title">Imagem de capa</h2>
        {project ? (
          <ImageUploadField
            label="Capa"
            value={coverUrl}
            onUpload={async (file) => {
              const updated = await api.projects.setCover(project.id, file)
              setCoverUrl(updated.coverUrl)
            }}
            hint="Formatos de imagem até 5 MB."
          />
        ) : (
          <p className="form-field__hint">Salve o projeto para poder enviar a imagem de capa.</p>
        )}
      </section>

      <div className="form-actions">
        <Button type="submit" loading={submitting}>
          {project ? 'Salvar alterações' : 'Criar projeto'}
        </Button>
        <Button variant="secondary" onClick={onCancel} disabled={submitting}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}
