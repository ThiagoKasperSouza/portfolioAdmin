import { useCallback, useEffect, useState } from 'react'
import { ErrorState, LoadingState } from '@/components/molecules/ResourceState'
import { PageHeader } from '@/components/templates/PageHeader'
import { CategoryManager } from '@/components/organisms/CategoryManager'
import { api, errorMessage } from '@/lib/api'
import type { Category, CategoryInput } from '@/types'

export function CategoriasPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setCategories(await api.categories.list())
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const refresh = async () => setCategories(await api.categories.list())

  return (
    <div className="stack">
      <PageHeader
        title="Categorias"
        description="Organize os projetos por categoria. Categorias em uso não podem ser excluídas."
      />
      {loading && <LoadingState label="Carregando categorias..." />}
      {error && <ErrorState message={error} onRetry={() => void load()} />}
      {!loading && !error && (
        <CategoryManager
          categories={categories}
          onCreate={async (input: CategoryInput) => {
            await api.categories.create(input)
            await refresh()
          }}
          onUpdate={async (id, input) => {
            await api.categories.update(id, input)
            await refresh()
          }}
          onDelete={async (id) => {
            await api.categories.remove(id)
            await refresh()
          }}
        />
      )}
    </div>
  )
}
