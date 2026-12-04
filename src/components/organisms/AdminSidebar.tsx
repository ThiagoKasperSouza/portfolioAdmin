import { NavLink } from 'react-router-dom'

const links = [
  { to: '/', label: 'Visão geral', icon: '◫', end: true },
  { to: '/sobre', label: 'Sobre', icon: '◉', end: false },
  { to: '/categorias', label: 'Categorias', icon: '▦', end: false },
  { to: '/projetos', label: 'Projetos', icon: '▤', end: false },
]

export function AdminSidebar() {
  return (
    <nav className="sidebar" aria-label="Navegação principal">
      <div className="sidebar__brand">
        <span className="sidebar__mark">P</span>
        <div>
          <strong>Portfólio</strong>
          <span>Painel administrativo</span>
        </div>
      </div>
      <ul className="sidebar__links">
        {links.map((link) => (
          <li key={link.to}>
            <NavLink
              to={link.to}
              end={link.end}
              className={({ isActive }) => `sidebar__link${isActive ? ' is-active' : ''}`}
            >
              <span aria-hidden="true">{link.icon}</span>
              {link.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
