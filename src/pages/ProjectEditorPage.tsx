import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ErrorState, LoadingState } from '@/components/molecules/ResourceState'
import { PageHeader } from '@/components/templates/PageHeader'
import { ProjectForm } from '@/components/organisms/ProjectForm'
import { api, errorMessage } from '@/lib/api'
import type { Category, Project, ProjectInput } from '@/types'

export function ProjectEditorPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const isNew = !id || id === 'novo'
  const [project, setProject] = useState<Project | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [categoryList, projectList] = await Promise.all([
        api.categories.list(),
        isNew ? Promise.resolve([]) : api.projects.list(),
      ])
      setCategories(categoryList)
      const found = projectList.find((item) => item.id === id)
      if (!isNew && !found) {
        setError('Projeto não encontrado.')
      } else {
        setProject(found ?? null)
      }
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setLoading(false)
    }
  }, [id, isNew])

  useEffect(() => {
    void load()
  }, [load])

  const handleSubmit = async (input: ProjectInput) => {
    setSubmitting(true)
    try {
      if (isNew) {
        await api.projects.create(input)
      } else if (id) {
        await api.projects.update(id, input)
      }
      navigate('/projetos')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="stack">
      <PageHeader
        title={isNew ? 'Novo projeto' : 'Editar projeto'}
        description={
          isNew
            ? 'Preencha os dados para cadastrar um novo projeto.'
            : 'Atualize as informações do projeto.'
        }
      />
      {loading && <LoadingState label="Carregando formulário..." />}
      {error && <ErrorState message={error} onRetry={() => void load()} />}
      {!loading && !error && (
        <ProjectForm
          key={project?.id ?? 'new'}
          categories={categories}
          project={project ?? undefined}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/projetos')}
          submitting={submitting}
        />
      )}
    </div>
  )
}
