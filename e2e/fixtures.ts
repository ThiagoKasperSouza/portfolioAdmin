import { test as base, expect, type Page } from '@playwright/test'
import { installMockApi, TEST_EMAIL, TEST_PASSWORD, type MockApi } from './mock-api'

export const test = base.extend<{ api: MockApi }>({
  // auto: toda spec passa a usar a API mockada, nunca a API pública.
  api: [
    async ({ page }, use) => {
      await use(await installMockApi(page))
    },
    { auto: true },
  ],
})

export { expect }

export async function login(page: Page): Promise<void> {
  await page.goto('/login')
  await page.getByLabel('E-mail').fill(TEST_EMAIL)
  await page.getByLabel('Senha').fill(TEST_PASSWORD)
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page).toHaveURL('/')
  await expect(page.getByRole('heading', { name: 'Visão geral' })).toBeVisible()
}
