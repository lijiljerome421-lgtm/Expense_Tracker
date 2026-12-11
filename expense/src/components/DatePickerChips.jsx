import React, { useEffect, useRef, useState } from 'react'
import {
  getRelativeDateString,
  toLocalDateString,
} from '../lib/utils.js'

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

function formatShortLabel(dateStr) {
  if (!dateStr) return ''
  const [y, m, d] = dateStr.split('-').map(Number)
  if (!y || !m || !d) return dateStr
  return `${MONTH_NAMES[m - 1]} ${d}`
}

export default function DatePickerChips({ value, onChange }) {
  const todayStr = getRelativeDateString(0)
  const yesterdayStr = getRelativeDateString(-1)

  const [mode, setMode] = useState(() => {
    if (value === yesterdayStr) return 'yesterday'
    if (value && value !== todayStr) return 'custom'
    return 'today'
  })

  const [open, setOpen] = useState(false)
  const [openUpward, setOpenUpward] = useState(true)
  const [viewYear, setViewYear] = useState(() => {
    const base = value || todayStr
    return Number(base.slice(0, 4)) || new Date().getFullYear()
  })
  const [viewMonth, setViewMonth] = useState(() => {
    const base = value || todayStr
    return (Number(base.slice(5, 7)) || new Date().getMonth() + 1) - 1
  })

  const wrapperRef = useRef(null)
  const customBtnRef = useRef(null)

  useEffect(() => {
    if (value === todayStr) {
      setMode('today')
    } else if (value === yesterdayStr) {
      setMode('yesterday')
    } else if (value) {
      setMode('custom')
    }
  }, [value, todayStr, yesterdayStr])

  useEffect(() => {
    if (!open) return
    const handleOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [open])

  const updatePopupDirection = () => {
    if (!customBtnRef.current) return
    const rect = customBtnRef.current.getBoundingClientRect()
    const spaceBelow = window.innerHeight - rect.bottom
    const spaceAbove = rect.top
    setOpenUpward(spaceBelow < 270 && spaceAbove > spaceBelow)
  }

  const selectToday = () => {
    setMode('today')
    setOpen(false)
    onChange(todayStr)
  }

  const selectYesterday = () => {
    setMode('yesterday')
    setOpen(false)
    onChange(yesterdayStr)
  }

  const openCustom = () => {
    const base = value || todayStr
    setViewYear(Number(base.slice(0, 4)) || new Date().getFullYear())
    setViewMonth((Number(base.slice(5, 7)) || new Date().getMonth() + 1) - 1)
    setMode('custom')
    updatePopupDirection()
    setOpen((prev) => !prev)
  }

  const changeMonth = (delta) => {
    const next = new Date(viewYear, viewMonth + delta, 1)
    setViewYear(next.getFullYear())
    setViewMonth(next.getMonth())
  }

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay()
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()

  const cells = []
  for (let i = 0; i < firstDayOfMonth; i += 1) {
    cells.push(null)
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(day)
  }

  return (
    <div ref={wrapperRef} className="relative inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={selectToday}
        className={`px-3 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
          mode === 'today' && !open
            ? 'bg-white text-black'
            : 'bg-zinc-800/90 text-zinc-300 hover:bg-zinc-700'
        }`}
      >
        Today
      </button>

      <button
        type="button"
        onClick={selectYesterday}
        className={`px-3 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
          mode === 'yesterday' && !open
            ? 'bg-white text-black'
            : 'bg-zinc-800/90 text-zinc-300 hover:bg-zinc-700'
        }`}
      >
        Yesterday
      </button>

      <button
        ref={customBtnRef}
        type="button"
        onClick={openCustom}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
          mode === 'custom' || open
            ? 'bg-emerald-400 text-black'
            : 'bg-zinc-800/90 text-zinc-300 hover:bg-zinc-700'
        }`}
      >
        <span aria-hidden="true">📅</span>
        <span>
          {mode === 'custom' && value ? formatShortLabel(value) : 'Custom'}
        </span>
      </button>

      {open && (
        <div
          className={`absolute left-0 z-50 w-64 rounded-2xl border border-zinc-700/80 bg-zinc-900 p-3 text-zinc-100 shadow-2xl ${
            openUpward ? 'bottom-full mb-2' : 'top-full mt-2'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <button
              type="button"
              onClick={() => changeMonth(-1)}
              className="w-7 h-7 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs flex items-center justify-center cursor-pointer"
              aria-label="Previous month"
            >
              ‹
            </button>
            <span className="text-xs font-semibold tracking-wide">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={() => changeMonth(1)}
              className="w-7 h-7 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs flex items-center justify-center cursor-pointer"
              aria-label="Next month"
            >
              ›
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {WEEKDAYS.map((wd) => (
              <span key={wd} className="text-[11px] text-zinc-400 font-medium">
                {wd}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {cells.map((day, idx) => {
              if (!day) {
                return <div key={`empty-${idx}`} className="h-7" />
              }
              const cellDateStr = toLocalDateString(
                new Date(viewYear, viewMonth, day)
              )
              const isSelected = value === cellDateStr
              const isToday = cellDateStr === todayStr

              return (
                <button
                  key={cellDateStr}
                  type="button"
                  onClick={() => {
                    onChange(cellDateStr)
                    setMode(
                      cellDateStr === todayStr
                        ? 'today'
                        : cellDateStr === yesterdayStr
                        ? 'yesterday'
                        : 'custom'
                    )
                    setOpen(false)
                  }}
                  className={`h-7 rounded-lg text-xs font-medium transition cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-400 text-black font-semibold'
                      : isToday
                      ? 'border border-emerald-400/70 text-emerald-300 hover:bg-zinc-800'
                      : 'text-zinc-200 hover:bg-zinc-800'
                  }`}
                >
                  {day}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}