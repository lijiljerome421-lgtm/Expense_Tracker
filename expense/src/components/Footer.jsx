import React from 'react'
import { NavLink } from 'react-router-dom'

const Footer = () => {
  const tabs = [
    { path: '/history', label: 'History' },
    { path: '/', label: 'Tap' },
    { path: '/analytics', label: 'Analytics' },
  ]

  const tabClass = ({ isActive }) =>
    isActive
      ? 'px-4 py-1.5 rounded-md bg-white text-neutral-950 font-bold text-xs'
      : 'px-4 py-1.5 rounded-md bg-neutral-900 hover:bg-neutral-800 text-neutral-300 border border-neutral-800 text-xs'

  return (
    <footer className="fixed bottom-0 left-0 right-0 bg-black border-t border-neutral-800 text-neutral-100 px-4 py-2 flex items-center justify-around">
      {tabs.map((tab) => (
        <NavLink
          key={tab.path}
          to={tab.path}
          end={tab.path === '/'}
          className={tabClass}
        >
          {tab.label}
        </NavLink>
      ))}
    </footer>
  )
}

export default Footer