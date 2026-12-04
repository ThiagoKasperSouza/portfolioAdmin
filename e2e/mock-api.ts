import type { Page, Route } from '@playwright/test'
import type { About, Category, Project } from '../src/types'

export const API_BASE = 'https://ptf-api.duckdns.org'
export const TEST_EMAIL = 'admin@example.com'
export const TEST_PASSWORD = 'secret123'

export interface RecordedRequest {
  method: string
  path: string
  body?: unknown
  authorization: string | null
}

export interface MockApi {
  requests: RecordedRequest[]
  findRequest: (method: string, path: string) => RecordedRequest | undefined
}

const corsHeaders = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
}

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export async function installMockApi(page: Page): Promise<MockApi> {
  const requests: RecordedRequest[] = []
  let sequence = 3

  let categories: Category[] = [
    { id: 'cat-web', name: 'Web', slug: 'web', order: 0, active: true },
    { id: 'cat-rt', name: 'Real Time', slug: 'real-time', order: 1, active: true },
  ]

  const makeProject = (
    id: string,
    name: string,
    category: Category,
    published: boolean,
    order: number,
  ): Project => ({
    id,
    slug: slugify(name),
    name,
    categoryId: category.id,
    tag: category.name,
    description: `Descrição de ${name}`,
    artifacts: [{ name: 'README', url: `${API_BASE}/docs/${id}.md` }],
    year: '2026',
    role: 'Backend',
    coverUrl: null,
    repositoryUrl: null,
    order,
    published,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    category,
  })

  let projects: Project[] = [
    makeProject('proj-1', 'Projeto Um', categories[0], true, 0),
    makeProject('proj-2', 'Projeto Dois', categories[1], false, 1),
  ]

  let about: About = {
    id: 1,
    description: 'Descrição inicial do portfólio.',
    portraitUrl: null,
    portraitAlt: null,
    trajectory: ['Primeira etapa'],
    skills: ['React', 'Node.js'],
    activities: [{ title: 'Produto digital', description: 'Escopo e entrega.' }],
    stats: [{ value: '03', label: 'Anos de experiência' }],
    updatedAt: '2026-01-01T00:00:00.000Z',
  }

  const respond = (route: Route, status: number, body?: unknown) =>
    route.fulfill({
      status,
      headers: { 'content-type': 'application/json', ...corsHeaders },
      body: body === undefined ? '' : JSON.stringify(body),
    })

  const noContent = (route: Route) => route.fulfill({ status: 204, headers: corsHeaders })

  const bodyOf = (route: Route): Record<string, unknown> | undefined => {
    const raw = route.request().postData()
    if (!raw) return undefined
    try {
      return JSON.parse(raw) as Record<string, unknown>
    } catch {
      return undefined
    }
  }

  const isAuthorized = (route: Route) =>
    route.request().headers()['authorization'] === 'Bearer test-token'

  await page.route(`${API_BASE}/**`, async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    const method = request.method()

    if (method === 'OPTIONS') return noContent(route)

    const body = bodyOf(route)
    requests.push({
      method,
      path,
      body,
      authorization: request.headers()['authorization'] ?? null,
    })

    if (path === '/api/admin/login' && method === 'POST') {
      if (body?.email === TEST_EMAIL && body?.password === TEST_PASSWORD) {
        return respond(route, 200, {
          token: 'test-token',
          admin: { id: 'admin-1', email: TEST_EMAIL },
        })
      }
      return respond(route, 401, { error: { code: 'UNAUTHORIZED', message: 'Credenciais inválidas' } })
    }

    if (path.startsWith('/api/admin/') && !isAuthorized(route)) {
      return respond(route, 401, { error: { code: 'UNAUTHORIZED', message: 'Não autenticado' } })
    }

    if (path === '/api/about' && method === 'GET') return respond(route, 200, about)

    if (path === '/api/admin/about' && method === 'PUT') {
      about = { ...about, ...(body as Partial<About>), updatedAt: new Date().toISOString() }
      return respond(route, 200, about)
    }

    if (path === '/api/admin/about/portrait' && method === 'POST') {
      about = { ...about, portraitUrl: `${API_BASE}/media/portrait.jpg`, portraitAlt: 'portrait.jpg' }
      return respond(route, 200, about)
    }

    if (path === '/api/categories' && method === 'GET') {
      return respond(route, 200, categories.filter((category) => category.active))
    }

    if (path === '/api/admin/categories' && method === 'GET') return respond(route, 200, categories)

    if (path === '/api/admin/categories' && method === 'POST') {
      const name = String(body?.name ?? '')
      const created: Category = {
        id: `cat-${sequence++}`,
        name,
        slug: slugify(name),
        order: Number(body?.order ?? 0),
        active: body?.active !== false,
      }
      categories = [...categories, created]
      return respond(route, 201, created)
    }

    const categoryMatch = path.match(/^\/api\/admin\/categories\/([^/]+)$/)
    if (categoryMatch) {
      const id = categoryMatch[1]
      if (method === 'PUT') {
        const current = categories.find((category) => category.id === id)
        if (!current) return respond(route, 404, { error: { code: 'NOT_FOUND', message: 'Categoria não encontrada' } })
        const updated: Category = {
          ...current,
          ...(body as Partial<Category>),
          slug: body?.name ? slugify(String(body.name)) : current.slug,
        }
        categories = categories.map((category) => (category.id === id ? updated : category))
        projects = projects.map((project) =>
          project.categoryId === id ? { ...project, category: updated } : project,
        )
        return respond(route, 200, updated)
      }
      if (method === 'DELETE') {
        if (projects.some((project) => project.categoryId === id)) {
          return respond(route, 409, { error: { code: 'CONFLICT', message: 'Categoria em uso por projetos' } })
        }
        categories = categories.filter((category) => category.id !== id)
        return noContent(route)
      }
    }

    if (path === '/api/admin/uploads' && method === 'POST') {
      return respond(route, 200, {
        name: 'arquivo.pdf',
        url: `${API_BASE}/media/arquivo.pdf`,
        key: 'arquivo.pdf',
      })
    }

    if (path === '/api/admin/projects/reorder' && method === 'PATCH') {
      const ids = (body?.ids as string[]) ?? []
      const byId = new Map(projects.map((project) => [project.id, project]))
      const reordered = [
        ...ids.map((id) => byId.get(id)).filter((project): project is Project => Boolean(project)),
        ...projects.filter((project) => !ids.includes(project.id)),
      ].map((project, index) => ({ ...project, order: index }))
      projects = reordered
      return respond(route, 200, { ok: true })
    }

    if (path === '/api/admin/projects' && method === 'GET') return respond(route, 200, projects)

    if (path === '/api/admin/projects' && method === 'POST') {
      const category = categories.find((item) => item.id === body?.categoryId) ?? categories[0]
      const name = String(body?.name ?? '')
      const id = `proj-${sequence++}`
      const created: Project = {
        ...makeProject(id, name, category, Boolean(body?.published), Number(body?.order ?? 0)),
        ...(body as Partial<Project>),
        id,
        category,
      }
      projects = [...projects, created]
      return respond(route, 201, created)
    }

    const projectMatch = path.match(/^\/api\/admin\/projects\/([^/]+)$/)
    if (projectMatch) {
      const id = projectMatch[1]
      if (method === 'PUT') {
        const current = projects.find((project) => project.id === id)
        if (!current) return respond(route, 404, { error: { code: 'NOT_FOUND', message: 'Projeto não encontrado' } })
        const updated = { ...current, ...(body as Partial<Project>) }
        projects = projects.map((project) => (project.id === id ? updated : project))
        return respond(route, 200, updated)
      }
      if (method === 'DELETE') {
        projects = projects.filter((project) => project.id !== id)
        return noContent(route)
      }
    }

    const coverMatch = path.match(/^\/api\/admin\/projects\/([^/]+)\/cover$/)
    if (coverMatch && method === 'POST') {
      const id = coverMatch[1]
      projects = projects.map((project) =>
        project.id === id ? { ...project, coverUrl: `${API_BASE}/media/cover.jpg` } : project,
      )
      return respond(route, 200, projects.find((project) => project.id === id))
    }

    return respond(route, 404, { error: { code: 'NOT_FOUND', message: `Rota não mockada: ${method} ${path}` } })
  })

  return {
    requests,
    findRequest: (method, path) => requests.find((request) => request.method === method && request.path === path),
  }
}
