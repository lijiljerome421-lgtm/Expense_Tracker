import React from 'react'
import { NavLink } from 'react-router-dom'

const Navbar = () => {
  const linkClass = ({ isActive }) =>
    isActive
      ? 'px-3 py-1.5 rounded-md bg-white text-neutral-950 font-bold text-xs flex items-center gap-1.5'
      : 'px-3 py-1.5 rounded-md bg-neutral-900 hover:bg-neutral-800 text-neutral-200 border border-neutral-800 text-xs flex items-center gap-1.5'

  return (
    <header className="w-full bg-black border-b border-neutral-800 text-neutral-100 px-4 py-3 flex items-center justify-between">
      <h1 className="font-bold text-lg">💸 Expense Tracker</h1>
      <div className="flex gap-2">
        <NavLink to="/settings" className={linkClass}>
          <span>⚙️</span>
          <span>Settings</span>
        </NavLink>
        <NavLink to="/login" className={linkClass}>
          <span>🔑</span>
          <span>Login</span>
        </NavLink>
      </div>
    </header>
  )
}

export default Navbar