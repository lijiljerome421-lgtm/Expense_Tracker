import React from 'react'
import { NavLink } from 'react-router-dom'

const Sidebar = () => {
  const navItems = [
    { path: '/', label: 'Tap', emoji: '➕' },
    { path: '/history', label: 'History', emoji: '📜' },
    { path: '/analytics', label: 'Analytics', emoji: '📊' },
    { path: '/settings', label: 'Settings', emoji: '⚙️' },
  ]

  const linkClass = ({ isActive }) =>
    isActive
      ? 'flex items-center gap-2.5 w-full px-4 py-2 rounded-md bg-white text-neutral-950 font-bold text-sm'
      : 'flex items-center gap-2.5 w-full px-4 py-2 rounded-md bg-neutral-900/60 hover:bg-neutral-800 text-neutral-300 border border-neutral-800/80 text-sm'

  return (
    <aside className="w-56 min-h-screen bg-black border-r border-neutral-800 text-neutral-100 p-5 flex flex-col justify-between">
      <div>
        <h2 className="text-xl font-bold mb-6">💸 Expense Tracker</h2>
        <nav className="flex flex-col gap-2">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={linkClass}
            >
              <span aria-hidden="true">{item.emoji}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <NavLink to="/login" className={linkClass}>
        <span aria-hidden="true">🔑</span>
        <span>Login</span>
      </NavLink>
    </aside>
  )
}

export default Sidebar