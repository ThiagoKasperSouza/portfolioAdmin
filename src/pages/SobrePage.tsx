import { useCallback, useEffect, useState } from 'react'
import { ErrorState, LoadingState } from '@/components/molecules/ResourceState'
import { PageHeader } from '@/components/templates/PageHeader'
import { AboutForm } from '@/components/organisms/AboutForm'
import { api, errorMessage } from '@/lib/api'
import type { About } from '@/types'

export function SobrePage() {
  const [about, setAbout] = useState<About | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setAbout(await api.about.get())
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  return (
    <div className="stack">
      <PageHeader
        title="Sobre"
        description="Conteúdo exibido na página inicial do portfólio."
      />
      {loading && <LoadingState label="Carregando informações..." />}
      {error && <ErrorState message={error} onRetry={() => void load()} />}
      {about && <AboutForm key={`${about.id}-${about.updatedAt}`} about={about} />}
    </div>
  )
}
