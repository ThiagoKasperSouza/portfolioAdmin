import { expect, test, login } from './fixtures'

test.beforeEach(async ({ page }) => {
  await login(page)
  await page.getByRole('link', { name: 'Sobre', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Sobre' })).toBeVisible()
})

test('carrega o conteúdo da API e salva alterações', async ({ page, api }) => {
  const description = page.getByRole('textbox', { name: 'Descrição', exact: true })
  await expect(description).toHaveValue('Descrição inicial do portfólio.')
  await expect(page.getByRole('textbox', { name: 'Skills 1', exact: true })).toHaveValue('React')

  await description.fill('Nova descrição do portfólio.')
  await page.getByRole('button', { name: '+ Adicionar skill' }).click()
  await page.getByRole('textbox', { name: 'Skills 3', exact: true }).fill('TypeScript')
  await page.getByRole('button', { name: 'Salvar alterações' }).click()

  await expect(page.getByRole('status')).toContainText('Informações salvas com sucesso.')
  await expect.poll(() => api.findRequest('PUT', '/api/admin/about')?.body).toMatchObject({
    description: 'Nova descrição do portfólio.',
    skills: ['React', 'Node.js', 'TypeScript'],
  })
})

test('envia o retrato e exibe a prévia', async ({ page, api }) => {
  await page.getByLabel('Selecionar retrato').setInputFiles({
    name: 'retrato.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from('imagem de teste'),
  })

  await expect(page.getByAltText('Prévia de retrato')).toHaveAttribute(
    'src',
    'https://ptf-api.duckdns.org/media/portrait.jpg',
  )
  await expect
    .poll(() => api.requests.some((request) => request.method === 'POST' && request.path === '/api/admin/about/portrait'))
    .toBe(true)
})
