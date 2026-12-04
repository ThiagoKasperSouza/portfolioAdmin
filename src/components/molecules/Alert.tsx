import type { ReactNode } from 'react'

type Tone = 'error' | 'success' | 'info'

export function Alert({
  tone = 'info',
  children,
  role = tone === 'error' ? 'alert' : 'status',
}: {
  tone?: Tone
  children: ReactNode
  role?: 'alert' | 'status'
}) {
  return (
    <div className={`alert alert--${tone}`} role={role}>
      {children}
    </div>
  )
}
