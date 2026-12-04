import { expect, test, login } from './fixtures'

test.beforeEach(async ({ page }) => {
  await login(page)
  await page.getByRole('link', { name: 'Categorias', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Categorias' })).toBeVisible()
})

test('lista as categorias retornadas pela API', async ({ page }) => {
  await expect(page.getByRole('row', { name: /Web/ })).toBeVisible()
  await expect(page.getByRole('row', { name: /Real Time/ })).toBeVisible()
})

test('cria uma categoria e envia os dados corretos', async ({ page, api }) => {
  await page.getByLabel('Nome da categoria').fill('Mobile')
  await page.getByLabel('Ordem').fill('2')
  await page.getByRole('button', { name: 'Adicionar categoria' }).click()

  await expect(page.getByRole('row', { name: /Mobile/ })).toBeVisible()
  await expect.poll(() => api.findRequest('POST', '/api/admin/categories')?.body).toEqual({
    name: 'Mobile',
    order: 2,
    active: true,
  })
})

test('edita uma categoria existente', async ({ page, api }) => {
  const row = page.getByRole('row', { name: /Web/ })
  await row.getByRole('button', { name: 'Editar' }).click()

  const editRow = page.locator('tbody tr').filter({ hasText: 'web' })
  await editRow.getByLabel('Nome da categoria').fill('Web atualizada')
  await editRow.getByRole('button', { name: 'Salvar' }).click()

  await expect(page.locator('tbody')).toContainText('web-atualizada')
  await expect.poll(() => api.findRequest('PUT', '/api/admin/categories/cat-web')?.body).toMatchObject({
    name: 'Web atualizada',
    order: 0,
    active: true,
  })
})

test('exclui uma categoria após confirmação', async ({ page, api }) => {
  await page.getByLabel('Nome da categoria').fill('Temporária')
  await page.getByRole('button', { name: 'Adicionar categoria' }).click()
  const row = page.getByRole('row', { name: /Temporária/ })

  await row.getByRole('button', { name: 'Excluir' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('Excluir categoria')
  await dialog.getByRole('button', { name: 'Excluir categoria' }).click()

  await expect(page.getByRole('row', { name: /Temporária/ })).toHaveCount(0)
  await expect
    .poll(() => api.requests.some((request) => request.method === 'DELETE' && request.path.endsWith('cat-3')))
    .toBe(true)
})

test('exibe a mensagem de erro quando a categoria está em uso (409)', async ({ page }) => {
  const row = page.getByRole('row', { name: /Web/ })
  await row.getByRole('button', { name: 'Excluir' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Excluir categoria' }).click()

  await expect(page.getByRole('alert')).toContainText('Categoria em uso por projetos')
  await expect(page.getByRole('row', { name: /Web/ })).toBeVisible()
})
