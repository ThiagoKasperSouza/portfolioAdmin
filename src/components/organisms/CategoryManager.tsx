import { useState, type FormEvent } from 'react'
import { Button } from '@/components/atoms/Button'
import { Checkbox } from '@/components/atoms/Checkbox'
import { Input } from '@/components/atoms/Input'
import { Badge } from '@/components/atoms/Badge'
import { Card } from '@/components/atoms/Card'
import { Alert } from '@/components/molecules/Alert'
import { FormField } from '@/components/molecules/FormField'
import { ConfirmDialog } from '@/components/molecules/ConfirmDialog'
import { errorMessage } from '@/lib/api'
import type { Category, CategoryInput } from '@/types'

interface CategoryManagerProps {
  categories: Category[]
  onCreate: (input: CategoryInput) => Promise<void>
  onUpdate: (id: string, input: Partial<CategoryInput>) => Promise<void>
  onDelete: (id: string) => Promise<void>
}

const emptyForm = { name: '', order: '0', active: true }

export function CategoryManager({ categories, onCreate, onUpdate, onDelete }: CategoryManagerProps) {
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState(emptyForm)
  const [deleting, setDeleting] = useState<Category | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleCreate = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await onCreate({ name: form.name.trim(), order: Number(form.order), active: form.active })
      setForm(emptyForm)
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setBusy(false)
    }
  }

  const startEdit = (category: Category) => {
    setEditingId(category.id)
    setEditForm({
      name: category.name,
      order: String(category.order),
      active: category.active,
    })
  }

  const handleUpdate = async (event: FormEvent) => {
    event.preventDefault()
    if (!editingId) return
    setBusy(true)
    setError(null)
    try {
      await onUpdate(editingId, {
        name: editForm.name.trim(),
        order: Number(editForm.order),
        active: editForm.active,
      })
      setEditingId(null)
    } catch (caught) {
      setError(errorMessage(caught))
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async () => {
    if (!deleting) return
    setBusy(true)
    setError(null)
    try {
      await onDelete(deleting.id)
      setDeleting(null)
    } catch (caught) {
      setError(errorMessage(caught))
      setDeleting(null)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="stack">
      {error && <Alert tone="error">{error}</Alert>}

      <Card>
        <h2 className="card__title">Nova categoria</h2>
        <form className="inline-form" onSubmit={handleCreate}>
          <FormField label="Nome da categoria" htmlFor="category-name" required>
            <Input
              id="category-name"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="Ex.: Web"
              required
            />
          </FormField>
          <FormField label="Ordem" htmlFor="category-order">
            <Input
              id="category-order"
              type="number"
              min={0}
              value={form.order}
              onChange={(event) => setForm({ ...form, order: event.target.value })}
            />
          </FormField>
          <Checkbox
            label="Categoria ativa"
            checked={form.active}
            onChange={(event) => setForm({ ...form, active: event.target.checked })}
          />
          <Button type="submit" loading={busy}>
            Adicionar categoria
          </Button>
        </form>
      </Card>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Nome</th>
              <th>Slug</th>
              <th>Ordem</th>
              <th>Status</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            {categories.length === 0 && (
              <tr>
                <td colSpan={5} className="table-empty">
                  Nenhuma categoria cadastrada.
                </td>
              </tr>
            )}
            {categories.map((category) => (
              <tr key={category.id}>
                {editingId === category.id ? (
                  <td colSpan={5}>
                    <form onSubmit={handleUpdate} className="table-row-form">
                      <Input
                        aria-label="Nome da categoria"
                        value={editForm.name}
                        onChange={(event) => setEditForm({ ...editForm, name: event.target.value })}
                        required
                      />
                      <span className="table-muted">{category.slug}</span>
                      <Input
                        aria-label="Ordem"
                        type="number"
                        min={0}
                        value={editForm.order}
                        onChange={(event) => setEditForm({ ...editForm, order: event.target.value })}
                      />
                      <Checkbox
                        label="Categoria ativa"
                        checked={editForm.active}
                        onChange={(event) => setEditForm({ ...editForm, active: event.target.checked })}
                      />
                      <div className="table-actions">
                        <Button type="submit" size="sm" loading={busy}>
                          Salvar
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setEditingId(null)}>
                          Cancelar
                        </Button>
                      </div>
                    </form>
                  </td>
                ) : (
                  <>
                    <td className="table-primary">{category.name}</td>
                    <td className="table-muted">{category.slug}</td>
                    <td>{category.order}</td>
                    <td>
                      <Badge tone={category.active ? 'success' : 'neutral'}>
                        {category.active ? 'Ativa' : 'Inativa'}
                      </Badge>
                    </td>
                    <td className="table-actions">
                      <Button variant="secondary" size="sm" onClick={() => startEdit(category)}>
                        Editar
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setDeleting(category)}>
                        Excluir
                      </Button>
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={deleting !== null}
        title="Excluir categoria"
        description={`Tem certeza que deseja excluir "${deleting?.name ?? ''}"? Categorias em uso não podem ser excluídas.`}
        confirmLabel="Excluir categoria"
        loading={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
