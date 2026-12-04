export {}

interface ElectronRequestPayload {
  baseUrl: string
  path: string
  method: string
  headers: Record<string, string>
  body?: string
  file?: { name: string; mimeType: string; data: string }
}

interface ElectronResponse {
  status: number
  ok: boolean
  body: unknown
}

declare global {
  interface Window {
    electronApi?: {
      request(payload: ElectronRequestPayload): Promise<ElectronResponse>
    }
  }
}
