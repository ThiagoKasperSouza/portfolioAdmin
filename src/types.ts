export interface Activity {
  title: string
  description: string
}

export interface Stat {
  value: string
  label: string
}

export interface Artifact {
  name: string
  url: string
}

export interface Category {
  id: string
  name: string
  slug: string
  order: number
  active: boolean
}

export interface CategoryInput {
  name: string
  order?: number
  active?: boolean
}

export interface About {
  id: number
  description: string
  portraitUrl: string | null
  portraitAlt: string | null
  trajectory: string[]
  skills: string[]
  activities: Activity[]
  stats: Stat[]
  updatedAt: string
}

export type AboutInput = Pick<
  About,
  'description' | 'trajectory' | 'skills' | 'activities' | 'stats'
>

export interface Project {
  id: string
  slug: string
  name: string
  categoryId: string
  tag: string
  description: string
  artifacts: Artifact[]
  year: string
  role: string
  coverUrl: string | null
  repositoryUrl: string | null
  order: number
  published: boolean
  createdAt: string
  updatedAt: string
  category?: Category
}

export interface ProjectInput {
  name: string
  categoryId: string
  tag: string
  description: string
  artifacts: Artifact[]
  year: string
  role: string
  repositoryUrl?: string | null
  order?: number
  published?: boolean
}

export interface Admin {
  id: string
  email: string
}

export interface LoginResponse {
  token: string
  admin: Admin
}

export interface UploadResponse {
  name: string
  url: string
  key: string
}
