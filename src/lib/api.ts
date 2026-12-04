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

interface TransportResult {
  status: number
  ok: boolean
  body: unknown
}

function messageFromErrorBody(body: unknown, status: number): string {
  const parsed = body as
    | { message?: string; error?: string | { code?: string; message?: string } }
    | null
  const fromError =
    parsed && (typeof parsed.error === 'string' ? parsed.error : parsed.error?.message ?? parsed.message)
  return fromError ?? `Erro ${status} ao comunicar com a API.`
}

async function filePayload(form: FormData) {
  const file = form.get('file')
  if (!(file instanceof File)) return undefined
  const bytes = new Uint8Array(await file.arrayBuffer())
  let binary = ''
  for (let index = 0; index < bytes.length; index += 8192) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 8192))
  }
  return { name: file.name, mimeType: file.type, data: btoa(binary) }
}

async function transport(
  path: string,
  init: RequestInit,
  headers: Headers,
): Promise<TransportResult> {
  // No Electron, o renderer não faz fetch cross-origin: o main process chama a API.
  if (window.electronApi) {
    const file = init.body instanceof FormData ? await filePayload(init.body) : undefined
    return window.electronApi.request({
      baseUrl: API_URL,
      path,
      method: init.method ?? 'GET',
      headers: Object.fromEntries(headers.entries()),
      body: file ? undefined : (init.body as string | undefined),
      file,
    })
  }

  try {
    const response = await fetch(`${API_URL}${path}`, { ...init, headers })
    if (response.status === 204) return { status: response.status, ok: response.ok, body: null }
    const text = await response.text()
    let body: unknown = null
    if (text) {
      try {
        body = JSON.parse(text)
      } catch {
        body = text
      }
    }
    return { status: response.status, ok: response.ok, body }
  } catch {
    throw new ApiError('Não foi possível conectar à API. Tente novamente.', 0)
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

  const { status, ok, body } = await transport(path, init, headers)

  if (status === 0) {
    throw new ApiError('Não foi possível conectar à API. Tente novamente.', 0)
  }
  if (status === 401) {
    tokenStore.clear()
    userStore.clear()
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
  }
  if (!ok) {
    throw new ApiError(messageFromErrorBody(body, status), status)
  }
  if (status === 204) {
    return undefined as T
  }
  return body as T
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
