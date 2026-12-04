import { expect, test, login } from './fixtures'
import { TEST_EMAIL } from './mock-api'

test('redireciona visitantes desautenticados para o login', async ({ page, api }) => {
  await page.goto('/categorias')
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible()
  expect(api.requests).toHaveLength(0)
})

test('rejeita credenciais inválidas', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('E-mail').fill(TEST_EMAIL)
  await page.getByLabel('Senha').fill('senha-errada')
  await page.getByRole('button', { name: 'Entrar' }).click()

  await expect(page.getByRole('alert')).toContainText('Credenciais inválidas')
  await expect(page).toHaveURL(/\/login$/)
})

test('autentica, carrega o painel e encerra a sessão', async ({ page }) => {
  await login(page)
  await expect(page.getByText(TEST_EMAIL)).toBeVisible()

  await page.getByRole('button', { name: 'Sair' }).click()
  await expect(page).toHaveURL(/\/login$/)

  await page.goto('/projetos')
  await expect(page).toHaveURL(/\/login$/)
})
