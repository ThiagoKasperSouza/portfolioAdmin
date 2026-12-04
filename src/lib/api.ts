import type {
  About,
  AboutInput,
  Admin,
  Category,
  CategoryInput,
  LoginResponse,
  Project,
  ProjectInput,
  UploadResponse,
} from '@/types'

export const API_URL = (import.meta.env.VITE_API_URL ?? 'https://ptf-api.duckdns.org').replace(
  /\/$/,
  '',
)

const TOKEN_KEY = 'portfolio-admin:token'
const USER_KEY = 'portfolio-admin:user'
export const UNAUTHORIZED_EVENT = 'portfolio-admin:unauthorized'

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export const userStore = {
  get(): Admin | null {
    try {
      const raw = localStorage.getItem(USER_KEY)
      return raw ? (JSON.parse(raw) as Admin) : null
    } catch {
      return null
    }
  },
  set(user: Admin) {
    localStorage.setItem(USER_KEY, JSON.stringify(user))
  },
  clear() {
    localStorage.removeItem(USER_KEY)
  },
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = tokenStore.get()
  const headers = new Headers(init.headers)
  if (!(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, { ...init, headers })
  } catch {
    throw new ApiError('Não foi possível conectar à API. Tente novamente.', 0)
  }

  if (response.status === 401) {
    tokenStore.clear()
    userStore.clear()
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
  }

  if (!response.ok) {
    let message = `Erro ${response.status} ao comunicar com a API.`
    try {
      const body = (await response.json()) as { message?: string; error?: string }
      if (body.message || body.error) message = body.message ?? body.error ?? message
    } catch {
      /* resposta sem corpo JSON */
    }
    throw new ApiError(message, response.status)
  }

  if (response.status === 204) {
    return undefined as T
  }
  return (await response.json()) as T
}

function jsonRequest<T>(path: string, method: string, body?: unknown): Promise<T> {
  return request<T>(path, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

function fileForm(file: File): FormData {
  const form = new FormData()
  form.append('file', file)
  return form
}

export const api = {
  auth: {
    login: (email: string, password: string) =>
      jsonRequest<LoginResponse>('/api/admin/login', 'POST', { email, password }),
  },
  about: {
    get: () => request<About>('/api/about'),
    update: (input: AboutInput) => jsonRequest<About>('/api/admin/about', 'PUT', input),
    setPortrait: (file: File) =>
      request<About>('/api/admin/about/portrait', {
        method: 'POST',
        body: fileForm(file),
      }),
  },
  categories: {
    list: () => request<Category[]>('/api/admin/categories'),
    create: (input: CategoryInput) =>
      jsonRequest<Category>('/api/admin/categories', 'POST', input),
    update: (id: string, input: Partial<CategoryInput>) =>
      jsonRequest<Category>(`/api/admin/categories/${id}`, 'PUT', input),
    remove: (id: string) => request<void>(`/api/admin/categories/${id}`, { method: 'DELETE' }),
  },
  projects: {
    list: () => request<Project[]>('/api/admin/projects'),
    create: (input: ProjectInput) => jsonRequest<Project>('/api/admin/projects', 'POST', input),
    update: (id: string, input: Partial<ProjectInput>) =>
      jsonRequest<Project>(`/api/admin/projects/${id}`, 'PUT', input),
    remove: (id: string) => request<void>(`/api/admin/projects/${id}`, { method: 'DELETE' }),
    reorder: (ids: string[]) =>
      jsonRequest<{ ok: boolean }>('/api/admin/projects/reorder', 'PATCH', { ids }),
    setCover: (id: string, file: File) =>
      request<Project>(`/api/admin/projects/${id}/cover`, {
        method: 'POST',
        body: fileForm(file),
      }),
  },
  uploads: {
    upload: (file: File) =>
      request<UploadResponse>('/api/admin/uploads', { method: 'POST', body: fileForm(file) }),
  },
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error) return error.message
  return 'Ocorreu um erro inesperado.'
}
