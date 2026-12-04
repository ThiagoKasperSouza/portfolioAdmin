import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/atoms/Button'
import { ErrorState, LoadingState } from '@/components/molecules/ResourceState'
import { PageHeader } from '@/components/templates/PageHeader'
import { ProjectList } from '@/components/organisms/ProjectList'
import { api, errorMessage } from '@/lib/api'
import type { Category, Project } from '@/types'

export function ProjetosPage() {
  const [projects, setProjects] = useState<Project[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [projectList, categoryList] = await Promise.all([
        api.projects.list(),
        api.categories.list(),
      ])
      setProjects(projectList)
      setCategories(categoryList)
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const refresh = async () => setProjects(await api.projects.list())

  return (
    <div className="stack">
      <PageHeader
        title="Projetos"
        description="Cadastre, edite e publique os projetos exibidos no portfólio."
        actions={
          <Link className="btn btn--primary" to="/projetos/novo">
            + Novo projeto
          </Link>
        }
      />
      {loading && <LoadingState label="Carregando projetos..." />}
      {error && <ErrorState message={error} onRetry={() => void load()} />}
      {!loading && !error && (
        <ProjectList
          projects={projects}
          categories={categories}
          onTogglePublish={async (project) => {
            await api.projects.update(project.id, { published: !project.published })
            await refresh()
          }}
          onDelete={async (project) => {
            await api.projects.remove(project.id)
            await refresh()
          }}
          onReorder={async (ids) => {
            await api.projects.reorder(ids)
            await refresh()
          }}
        />
      )}
      {!loading && !error && projects.length === 0 && (
        <Button variant="secondary" onClick={() => void load()}>
          Recarregar lista
        </Button>
      )}
    </div>
  )
}
