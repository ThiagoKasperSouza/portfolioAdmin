import { expect, test, login } from './fixtures'

test.beforeEach(async ({ page }) => {
  await login(page)
  await page.getByRole('link', { name: 'Projetos', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Projetos' })).toBeVisible()
})

test('lista, filtra e busca projetos', async ({ page }) => {
  await expect(page.getByRole('row', { name: /Projeto Um/ })).toBeVisible()
  await expect(page.getByRole('row', { name: /Projeto Dois/ })).toBeVisible()

  await page.getByLabel('Filtrar por categoria').selectOption({ label: 'Real Time' })
  await expect(page.getByRole('row', { name: /Projeto Dois/ })).toBeVisible()
  await expect(page.getByRole('row', { name: /Projeto Um/ })).toHaveCount(0)

  await page.getByLabel('Filtrar por categoria').selectOption('')
  await page.getByLabel('Buscar projeto').fill('Um')
  await expect(page.getByRole('row', { name: /Projeto Um/ })).toBeVisible()
  await expect(page.getByRole('row', { name: /Projeto Dois/ })).toHaveCount(0)
})

test('publica um projeto via PUT', async ({ page, api }) => {
  const row = page.getByRole('row', { name: /Projeto Dois/ })
  await expect(row).toContainText('Rascunho')
  await row.getByRole('button', { name: 'Publicar' }).click()

  await expect(page.getByRole('row', { name: /Projeto Dois/ })).toContainText('Publicado')
  await expect
    .poll(() => api.findRequest('PUT', '/api/admin/projects/proj-2')?.body)
    .toEqual({ published: true })
})

test('cria projeto com artefato enviado por upload', async ({ page, api }) => {
  await page.getByRole('link', { name: /Novo projeto/ }).click()
  await expect(page).toHaveURL(/\/projetos\/novo$/)

  await page.getByRole('textbox', { name: 'Nome', exact: true }).fill('Projeto Novo')
  await page.getByRole('combobox', { name: 'Categoria', exact: true }).selectOption({ label: 'Web' })
  await page.getByRole('textbox', { name: 'Tag', exact: true }).fill('Produto digital')
  await page.getByRole('textbox', { name: 'Ano', exact: true }).fill('2026')
  await page.getByRole('textbox', { name: 'Função', exact: true }).fill('Fullstack')
  await page.getByRole('textbox', { name: 'Descrição', exact: true }).fill('Projeto criado pelo teste e2e.')

  await page.getByLabel('Enviar arquivo como artefato').setInputFiles({
    name: 'arquivo.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('conteudo de teste'),
  })
  await expect(page.getByLabel('Nome do artefato 1')).toHaveValue('arquivo.pdf')
  await expect(page.getByLabel('URL do artefato 1')).toHaveValue(
    'https://ptf-api.duckdns.org/media/arquivo.pdf',
  )

  await page.getByRole('button', { name: 'Criar projeto' }).click()
  await expect(page).toHaveURL(/\/projetos$/)
  await expect(page.getByRole('row', { name: /Projeto Novo/ })).toBeVisible()

  const created = api.findRequest('POST', '/api/admin/projects')
  expect(created?.body).toMatchObject({
    name: 'Projeto Novo',
    categoryId: 'cat-web',
    published: false,
  })
  expect((created?.body as { artifacts?: { name: string; url: string }[] })?.artifacts).toEqual([
    { name: 'arquivo.pdf', url: 'https://ptf-api.duckdns.org/media/arquivo.pdf' },
  ])
})

test('edita e exclui um projeto', async ({ page, api }) => {
  await page.getByRole('row', { name: /Projeto Um/ }).getByRole('link', { name: 'Editar' }).click()
  await expect(page).toHaveURL(/\/projetos\/proj-1$/)

  await page.getByRole('textbox', { name: 'Nome', exact: true }).fill('Projeto Um Editado')
  await page.getByRole('button', { name: 'Salvar alterações' }).click()
  await expect(page).toHaveURL(/\/projetos$/)
  await expect(page.getByRole('row', { name: /Projeto Um Editado/ })).toBeVisible()

  await page.getByRole('row', { name: /Projeto Um Editado/ }).getByRole('button', { name: 'Excluir' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Excluir projeto' }).click()
  await expect(page.getByRole('row', { name: /Projeto Um Editado/ })).toHaveCount(0)
  await expect
    .poll(() => api.requests.some((request) => request.method === 'DELETE' && request.path.endsWith('proj-1')))
    .toBe(true)
})

test('reordena projetos', async ({ page, api }) => {
  await page.getByLabel('Mover Projeto Dois para cima').click()
  await expect
    .poll(() => api.findRequest('PATCH', '/api/admin/projects/reorder')?.body)
    .toEqual({ ids: ['proj-2', 'proj-1'] })
})
