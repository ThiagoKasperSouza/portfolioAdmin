import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/atoms/Button'
import { Badge } from '@/components/atoms/Badge'
import { Input, Select } from '@/components/atoms/Input'
import { Alert } from '@/components/molecules/Alert'
import { ConfirmDialog } from '@/components/molecules/ConfirmDialog'
import { errorMessage } from '@/lib/api'
import type { Category, Project } from '@/types'

interface ProjectListProps {
  projects: Project[]
  categories: Category[]
  onTogglePublish: (project: Project) => Promise<void>
  onDelete: (project: Project) => Promise<void>
  onReorder: (ids: string[]) => Promise<void>
}

export function ProjectList({
  projects,
  categories,
  onTogglePublish,
  onDelete,
  onReorder,
}: ProjectListProps) {
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [deleting, setDeleting] = useState<Project | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return projects.filter((project) => {
      const matchesCategory = !categoryFilter || project.categoryId === categoryFilter
      const matchesTerm =
        !term ||
        project.name.toLowerCase().includes(term) ||
        project.tag.toLowerCase().includes(term) ||
        project.description.toLowerCase().includes(term)
      return matchesCategory && matchesTerm
    })
  }, [projects, search, categoryFilter])

  const runAction = async (action: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setBusy(false)
    }
  }

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= filtered.length) return
    const reordered = [...filtered]
    ;[reordered[index], reordered[target]] = [reordered[target], reordered[index]]
    const position = new Map(reordered.map((project, i) => [project.id, i]))
    const ids = projects
      .map((project) => project.id)
      .sort((a, b) => (position.get(a) ?? 0) - (position.get(b) ?? 0))
    void runAction(() => onReorder(ids))
  }

  return (
    <div className="stack">
      {error && <Alert tone="error">{error}</Alert>}

      <div className="toolbar">
        <Input
          aria-label="Buscar projeto"
          type="search"
          placeholder="Buscar projeto..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <Select
          aria-label="Filtrar por categoria"
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
        >
          <option value="">Todas as categorias</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>
        <span className="toolbar__count">
          {filtered.length} de {projects.length} projetos
        </span>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Projeto</th>
              <th>Categoria</th>
              <th>Ano</th>
              <th>Status</th>
              <th>Ordem</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="table-empty">
                  Nenhum projeto encontrado.
                </td>
              </tr>
            )}
            {filtered.map((project, index) => (
              <tr key={project.id}>
                <td className="table-primary">
                  <div className="project-cell">
                    {project.coverUrl ? (
                      <img src={project.coverUrl} alt="" className="project-cell__cover" />
                    ) : (
                      <span className="project-cell__cover project-cell__cover--empty" aria-hidden="true">
                        ▤
                      </span>
                    )}
                    <div>
                      <Link to={`/projetos/${project.id}`}>{project.name}</Link>
                      <span className="table-muted">{project.tag}</span>
                    </div>
                  </div>
                </td>
                <td>{project.category?.name ?? '—'}</td>
                <td>{project.year}</td>
                <td>
                  <Badge tone={project.published ? 'success' : 'warning'}>
                    {project.published ? 'Publicado' : 'Rascunho'}
                  </Badge>
                </td>
                <td>
                  <div className="order-actions">
                    <span>{project.order}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Mover ${project.name} para cima`}
                      disabled={busy || index === 0}
                      onClick={() => move(index, -1)}
                    >
                      ↑
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Mover ${project.name} para baixo`}
                      disabled={busy || index === filtered.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      ↓
                    </Button>
                  </div>
                </td>
                <td className="table-actions">
                  <Link className="btn btn--secondary btn--sm" to={`/projetos/${project.id}`}>
                    Editar
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    onClick={() => void runAction(() => onTogglePublish(project))}
                  >
                    {project.published ? 'Despublicar' : 'Publicar'}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setDeleting(project)}>
                    Excluir
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={deleting !== null}
        title="Excluir projeto"
        description={`Tem certeza que deseja excluir "${deleting?.name ?? ''}"? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir projeto"
        loading={busy}
        onConfirm={() => {
          const target = deleting
          setDeleting(null)
          if (target) void runAction(() => onDelete(target))
        }}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
