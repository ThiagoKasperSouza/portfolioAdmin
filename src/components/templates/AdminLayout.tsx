import { Outlet } from 'react-router-dom'
import { AdminHeader } from '@/components/organisms/AdminHeader'
import { AdminSidebar } from '@/components/organisms/AdminSidebar'

export function AdminLayout() {
  return (
    <div className="admin-layout">
      <AdminSidebar />
      <div className="admin-layout__main">
        <AdminHeader />
        <main className="admin-layout__content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
