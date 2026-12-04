import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Card } from '@/components/atoms/Card'
import { StatCard } from '@/components/molecules/StatCard'
import { ErrorState, LoadingState } from '@/components/molecules/ResourceState'
import { PageHeader } from '@/components/templates/PageHeader'
import { api, errorMessage } from '@/lib/api'
import type { Category, Project } from '@/types'

export function DashboardPage() {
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

  if (loading) return <LoadingState />
  if (error) return <ErrorState message={error} onRetry={() => void load()} />

  const published = projects.filter((project) => project.published).length

  return (
    <div className="stack">
      <PageHeader
        title="Visão geral"
        description="Resumo do conteúdo gerenciado pela API do portfólio."
      />
      <div className="stats-grid">
        <StatCard label="Projetos" value={projects.length} hint="total cadastrado" />
        <StatCard label="Publicados" value={published} hint="visíveis no site" />
        <StatCard label="Rascunhos" value={projects.length - published} />
        <StatCard label="Categorias" value={categories.length} />
      </div>
      <div className="quick-grid">
        <Card>
          <h2 className="card__title">Conteúdo do site</h2>
          <p className="card__text">Edite a apresentação e os indicadores exibidos na página Sobre.</p>
          <Link className="btn btn--secondary btn--sm" to="/sobre">
            Editar Sobre
          </Link>
        </Card>
        <Card>
          <h2 className="card__title">Organização</h2>
          <p className="card__text">Cadastre e mantenha as categorias usadas pelos projetos.</p>
          <Link className="btn btn--secondary btn--sm" to="/categorias">
            Gerenciar categorias
          </Link>
        </Card>
        <Card>
          <h2 className="card__title">Portfólio</h2>
          <p className="card__text">Crie projetos, vincule artefatos e controle a publicação.</p>
          <Link className="btn btn--secondary btn--sm" to="/projetos">
            Gerenciar projetos
          </Link>
        </Card>
      </div>
    </div>
  )
}
