import React, { useRef, useState } from 'react'
import { sanitizeAutoTags, toLocalDateString } from '../lib/utils.js'
import DatePickerChips from './DatePickerChips.jsx'

const SWIPE_THRESHOLD = 75

export default function SwipeExpenseRow({
  item,
  categories = [],
  onUpdate,
  onDelete,
  isCredit = false,
}) {
  const [offsetX, setOffsetX] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [saving, setSaving] = useState(false)

  const [amount, setAmount] = useState(String(item.amount ?? ''))
  const [category, setCategory] = useState(item.category || categories[0] || 'Food')
  const [description, setDescription] = useState(
    item.description || item.title || item.note || ''
  )
  const [date, setDate] = useState(toLocalDateString(item.date))
  const [tagsInput, setTagsInput] = useState(
    Array.isArray(item.tags) ? item.tags.join(', ') : ''
  )

  const startXRef = useRef(null)
  const pointerIdRef = useRef(null)

  const openEditor = () => {
    setOffsetX(0)
    setAmount(String(item.amount ?? ''))
    setCategory(item.category || categories[0] || 'Food')
    setDescription(item.description || item.title || item.note || '')
    setDate(toLocalDateString(item.date))
    setTagsInput(Array.isArray(item.tags) ? item.tags.join(', ') : '')
    setIsEditing(true)
  }

  const handlePointerDown = (e) => {
    if (isEditing) return
    if (e.target.closest('button, input, select, a')) return
    startXRef.current = e.clientX
    pointerIdRef.current = e.pointerId
    setDragging(true)
  }

  const handlePointerMove = (e) => {
    if (!dragging || startXRef.current === null || isEditing) return
    const delta = e.clientX - startXRef.current
    const clamped = Math.max(-130, Math.min(130, delta))
    setOffsetX(clamped)
  }

  const finishSwipe = () => {
    if (!dragging) return
    setDragging(false)
    startXRef.current = null
    pointerIdRef.current = null

    if (offsetX >= SWIPE_THRESHOLD) {
      // Swiped RIGHT -> Delete immediately
      setOffsetX(0)
      onDelete(item._id)
      return
    }

    if (offsetX <= -SWIPE_THRESHOLD) {
      // Swiped LEFT -> Open locked Edit box
      openEditor()
      return
    }

    setOffsetX(0)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    const numericAmount = Number(amount)
    if (!numericAmount || numericAmount <= 0) return

    const rawTags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)

    const cleanTags = isCredit ? [] : sanitizeAutoTags(rawTags, category)

    setSaving(true)
    try {
      await onUpdate(item._id, {
        amount: numericAmount,
        category: isCredit ? 'Credit' : category,
        description: description.trim(),
        date,
        tags: cleanTags,
      })
      setIsEditing(false)
    } finally {
      setSaving(false)
    }
  }

  const displayTags = isCredit
    ? []
    : sanitizeAutoTags(item.tags || [], item.category || '')

  const formattedTime = item.createdAt
    ? new Date(item.createdAt).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      })
    : ''

  if (isEditing) {
    return (
      <form
        onSubmit={handleSave}
        onClick={(e) => e.stopPropagation()}
        className="rounded-2xl border border-zinc-700 bg-zinc-900/95 p-4 space-y-3 shadow-xl"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            {isCredit ? 'Edit Credit' : 'Edit Expense'}
          </span>
          <span className="text-[11px] text-zinc-400">
            Click Save when finished
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Amount (₹)</label>
            <input
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              required
            />
          </div>

          {!isCredit && (
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
              >
                {[...new Set([category, ...categories].filter(Boolean))].map(
                  (cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  )
                )}
              </select>
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs text-zinc-400 mb-1">
            {isCredit ? 'Source / Note' : 'Description'}
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={isCredit ? 'e.g. Salary, Freelance, Refund' : 'What was this for?'}
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
          />
        </div>

        {!isCredit && (
          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              Tags (comma separated)
            </label>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="#trip, #lunch"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>
        )}

        <div>
          <label className="block text-xs text-zinc-400 mb-1.5">Date</label>
          <DatePickerChips value={date} onChange={setDate} />
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={() => setIsEditing(false)}
            disabled={saving}
            className="px-3.5 py-1.5 rounded-xl bg-zinc-800 text-xs font-medium text-zinc-300 hover:bg-zinc-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-1.5 rounded-xl bg-emerald-500 text-xs font-semibold text-black hover:bg-emerald-400 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    )
  }

  return (
    <div className="relative overflow-hidden rounded-2xl select-none">
      {/* Background reveal layers for swipe */}
      <div className="absolute inset-0 flex items-center justify-between px-5 pointer-events-none">
        <div
          className={`flex items-center gap-1.5 text-xs font-semibold transition-opacity ${
            offsetX > 20 ? 'opacity-100 text-red-400' : 'opacity-0'
          }`}
        >
          <span>🗑️</span>
          <span>Delete</span>
        </div>
        <div
          className={`flex items-center gap-1.5 text-xs font-semibold transition-opacity ${
            offsetX < -20 ? 'opacity-100 text-emerald-400' : 'opacity-0'
          }`}
        >
          <span>✏️</span>
          <span>Edit</span>
        </div>
      </div>

      {/* Foreground draggable row */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishSwipe}
        onPointerCancel={finishSwipe}
        style={{
          transform: `translateX(${offsetX}px)`,
          transition: dragging ? 'none' : 'transform 180ms ease-out',
        }}
        className="relative flex items-center justify-between gap-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/90 px-4 py-3.5 touch-pan-y cursor-grab active:cursor-grabbing"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`text-base font-bold ${
                isCredit ? 'text-emerald-400' : 'text-white'
              }`}
            >
              {isCredit ? '+' : ''}₹{Number(item.amount || 0).toLocaleString('en-IN')}
            </span>

            {!isCredit && item.category && (
              <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-xs font-medium text-zinc-200">
                {item.category}
              </span>
            )}

            {displayTags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-emerald-950/80 border border-emerald-800/60 px-2 py-0.5 text-[11px] font-medium text-emerald-300"
              >
                {tag}
              </span>
            ))}
          </div>

          {description && (
            <p className="mt-1 truncate text-sm text-zinc-300">{description}</p>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {item.receiptUrl && (
            <img
              src={item.receiptUrl}
              alt="Receipt"
              className="h-10 w-10 rounded-lg object-cover border border-zinc-700"
            />
          )}

          <div className="text-right">
            {formattedTime && (
              <p className="text-xs text-zinc-400">{formattedTime}</p>
            )}
            <div className="mt-1 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={openEditor}
                className="text-[11px] text-zinc-400 hover:text-emerald-400"
                title="Edit (or swipe left)"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => onDelete(item._id)}
                className="text-[11px] text-zinc-400 hover:text-red-400"
                title="Delete (or swipe right)"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}