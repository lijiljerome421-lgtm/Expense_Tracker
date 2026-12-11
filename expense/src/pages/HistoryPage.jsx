import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  normalizeLabel,
  sanitizeAutoTags,
  toLocalDateString,
} from '../lib/utils.js'
import DatePickerChips from '../components/DatePickerChips.jsx'

const SWIPE_TRIGGER_PX = 24
const PARKED_OFFSET_PX = 44 // ~1 cm slide and stay put

function isCreditEntry(item) {
  return (
    item?.entryType === 'credit' ||
    item?.type === 'credit' ||
    String(item?.category || '').trim().toLowerCase() === 'credit'
  )
}

function SwipeableEntryRow({
  entry,
  onOpenPhoto,
  onOpenEdit,
  onDeleteEntry,
  isCredit = false,
}) {
  const [offsetX, setOffsetX] = useState(0)
  const [dragging, setDragging] = useState(false)
  const startXRef = useRef(null)
  const startOffsetRef = useRef(0)

  const entryId = entry._id || entry.id

  const handlePointerDown = (e) => {
    if (e.target.closest('button')) return
    startXRef.current = e.clientX
    startOffsetRef.current = offsetX
    setDragging(true)
  }

  const handlePointerMove = (e) => {
    if (!dragging || startXRef.current === null) return
    const delta = e.clientX - startXRef.current
    const next = Math.max(-68, Math.min(68, startOffsetRef.current + delta))
    setOffsetX(next)
  }

  const handlePointerUp = () => {
    if (!dragging) return
    setDragging(false)
    startXRef.current = null

    // Slide to ~1 cm and stay parked so user can click Delete/Edit or slide back
    if (offsetX >= SWIPE_TRIGGER_PX) {
      setOffsetX(PARKED_OFFSET_PX)
    } else if (offsetX <= -SWIPE_TRIGGER_PX) {
      setOffsetX(-PARKED_OFFSET_PX)
    } else {
      setOffsetX(0)
    }
  }

  const cleanTags = isCredit
    ? []
    : sanitizeAutoTags(
        Array.isArray(entry.tags) ? entry.tags : entry.tag ? [entry.tag] : [],
        entry.category || ''
      )

  const formattedTime = entry.createdAt
    ? new Date(entry.createdAt).toLocaleTimeString('en-IN', {
        hour: 'numeric',
        minute: '2-digit',
      })
    : ''

  return (
    <div className="relative overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900 select-none">
      {/* Parked action layer revealed when swiped right (Delete) or left (Edit) */}
      <div className="absolute inset-0 flex items-center justify-between px-2">
        <button
          type="button"
          onClick={() => {
            setOffsetX(0)
            onDeleteEntry(entryId)
          }}
          className="rounded-lg bg-red-500/20 border border-red-500/40 px-2.5 py-1.5 text-[11px] font-semibold text-red-300 hover:bg-red-500/30 cursor-pointer"
        >
          Delete
        </button>

        <button
          type="button"
          onClick={() => {
            setOffsetX(0)
            onOpenEdit(entry)
          }}
          className="rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/30 cursor-pointer"
        >
          Edit
        </button>
      </div>

      {/* Foreground Row */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{
          transform: `translateX(${offsetX}px)`,
          transition: dragging ? 'none' : 'transform 160ms ease-out',
        }}
        className="relative z-10 flex items-center justify-between gap-3 bg-zinc-900 p-3.5 touch-pan-y cursor-grab active:cursor-grabbing"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`text-base font-bold ${
                isCredit ? 'text-emerald-400' : 'text-white'
              }`}
            >
              {isCredit ? '+' : ''}₹{Number(entry.amount || 0).toFixed(2)}
            </span>

            {!isCredit && entry.category && (
              <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-xs font-medium text-zinc-300">
                {entry.category}
              </span>
            )}

            {cleanTags.map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300"
              >
                {tag}
              </span>
            ))}

            {entry.pendingSync && (
              <span className="rounded-md bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                Pending sync
              </span>
            )}
          </div>

          {entry.note && (
            <p className="mt-1 truncate text-xs text-zinc-300">{entry.note}</p>
          )}
          {formattedTime && (
            <p className="mt-0.5 text-[11px] text-zinc-500">{formattedTime}</p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isCredit && entry.photoUrl && (
            <button
              type="button"
              onClick={() => onOpenPhoto(entry.photoUrl)}
              title="View receipt photo"
              className="h-11 w-11 overflow-hidden rounded-lg border border-zinc-700 bg-zinc-800 hover:border-white transition cursor-pointer"
            >
              <img
                src={entry.photoUrl}
                alt="Receipt thumbnail"
                className="h-full w-full object-cover"
              />
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenEdit(entry)}
            className="rounded-md border border-zinc-800 px-2.5 py-1 text-xs text-zinc-300 hover:border-emerald-500/50 hover:text-emerald-300 cursor-pointer"
          >
            Edit
          </button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onDeleteEntry(entryId)}
            className="border border-zinc-800 text-zinc-400 hover:border-red-800 hover:bg-red-950/40 hover:text-red-300 cursor-pointer"
          >
            Delete
          </Button>
        </div>
      </div>
    </div>
  )
}

function formatDateGroupHeader(dateKey) {
  const todayKey = toLocalDateString(new Date())
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayKey = toLocalDateString(yesterday)

  if (dateKey === todayKey) return 'TODAY'
  if (dateKey === yesterdayKey) return 'YESTERDAY'

  const [y, m, d] = dateKey.split('-').map(Number)
  if (!y || !m || !d) return dateKey
  return new Date(y, m - 1, d)
    .toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
    .toUpperCase()
}

export default function HistoryPage({
  expenses = [],
  credits = [],
  categories = [],
  onUpdateExpense,
  onDeleteExpense,
  onUpdateCredit,
  onDeleteCredit,
}) {
  const [sectionTab, setSectionTab] = useState('expenses') // 'expenses' | 'credit'
  const [selectedTag, setSelectedTag] = useState('all')
  const [previewPhoto, setPreviewPhoto] = useState(null)
  const [editingEntry, setEditingEntry] = useState(null)
  const [editAmount, setEditAmount] = useState('')
  const [editCategory, setEditCategory] = useState('')
  const [editTag, setEditTag] = useState('')
  const [editNote, setEditNote] = useState('')
  const [editDate, setEditDate] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)

  const creditList = useMemo(() => {
    const fromProp = Array.isArray(credits) ? credits : []
    const fromExpenses = (Array.isArray(expenses) ? expenses : []).filter(
      isCreditEntry
    )
    const combined = [...fromProp, ...fromExpenses]
    const seen = new Set()
    return combined.filter((item, idx) => {
      const id = String(item?._id || item?.id || `idx_${idx}`)
      if (seen.has(id)) return false
      seen.add(id)
      return true
    })
  }, [credits, expenses])

  const expenseList = useMemo(
    () =>
      (Array.isArray(expenses) ? expenses : []).filter(
        (item) => !isCreditEntry(item)
      ),
    [expenses]
  )

  const totalCredit = useMemo(
    () => creditList.reduce((sum, item) => sum + (Number(item.amount) || 0), 0),
    [creditList]
  )

  const allTags = useMemo(() => {
    const seen = new Map()
    expenseList.forEach((exp) => {
      const cleaned = sanitizeAutoTags(
        Array.isArray(exp.tags) ? exp.tags : exp.tag ? [exp.tag] : [],
        exp.category || ''
      )
      cleaned.forEach((t) => {
        const bare = t.replace(/^#/, '')
        const key = normalizeLabel(bare)
        if (key && !seen.has(key)) {
          seen.set(key, bare)
        }
      })
    })
    return Array.from(seen.values())
  }, [expenseList])

  const userCreatedTags = useMemo(() => allTags.slice(0, 4), [allTags])

  const filteredExpenses = useMemo(() => {
    if (selectedTag === 'all') return expenseList
    return expenseList.filter((exp) => {
      const cleaned = sanitizeAutoTags(
        Array.isArray(exp.tags) ? exp.tags : exp.tag ? [exp.tag] : [],
        exp.category || ''
      )
      return cleaned.some(
        (t) => normalizeLabel(t) === normalizeLabel(selectedTag)
      )
    })
  }, [expenseList, selectedTag])

  const filteredTotal = useMemo(
    () => filteredExpenses.reduce((sum, exp) => sum + (Number(exp.amount) || 0), 0),
    [filteredExpenses]
  )

  const groupedExpenses = useMemo(() => {
    const map = new Map()
    filteredExpenses.forEach((exp) => {
      const key = toLocalDateString(exp.date || exp.createdAt || new Date())
      const existing = map.get(key) || { dateKey: key, items: [], total: 0 }
      existing.items.push(exp)
      existing.total += Number(exp.amount) || 0
      map.set(key, existing)
    })
    return Array.from(map.values()).sort((a, b) =>
      b.dateKey.localeCompare(a.dateKey)
    )
  }, [filteredExpenses])

  const groupedCredits = useMemo(() => {
    const map = new Map()
    creditList.forEach((item) => {
      const key = toLocalDateString(item.date || item.createdAt || new Date())
      const existing = map.get(key) || { dateKey: key, items: [], total: 0 }
      existing.items.push(item)
      existing.total += Number(item.amount) || 0
      map.set(key, existing)
    })
    return Array.from(map.values()).sort((a, b) =>
      b.dateKey.localeCompare(a.dateKey)
    )
  }, [creditList])

  useEffect(() => {
    if (
      selectedTag !== 'all' &&
      !allTags.some((t) => normalizeLabel(t) === normalizeLabel(selectedTag))
    ) {
      setSelectedTag('all')
    }
  }, [allTags, selectedTag])

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setPreviewPhoto(null)
        setEditingEntry(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const openEditModal = (entry, isCreditMode = false) => {
    setEditingEntry({ ...entry, _isCredit: isCreditMode })
    setEditAmount(String(entry.amount ?? ''))
    setEditCategory(entry.category || categories[0] || '')
    const currentTags = sanitizeAutoTags(
      Array.isArray(entry.tags) ? entry.tags : entry.tag ? [entry.tag] : [],
      entry.category || ''
    )
    setEditTag(currentTags.map((t) => t.replace(/^#/, '')).join(', '))
    setEditNote(entry.note || '')
    setEditDate(toLocalDateString(entry.date || entry.createdAt || new Date()))
  }

  const handleEditAmountChange = (e) => {
    const raw = e.target.value
    if (/^\d*\.?\d{0,2}$/.test(raw)) {
      setEditAmount(raw)
    }
  }

  const handleSaveEdit = async (e) => {
    e.preventDefault()
    if (!editingEntry) return
    const numeric = Number(editAmount)
    if (!editAmount || Number.isNaN(numeric) || numeric <= 0) return

    const isCreditItem = Boolean(editingEntry._isCredit)
    const cleanTags = isCreditItem
      ? []
      : sanitizeAutoTags(
          editTag
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
          editCategory
        )

    setSavingEdit(true)
    try {
      const id = editingEntry._id || editingEntry.id
      if (isCreditItem && typeof onUpdateCredit === 'function') {
        await onUpdateCredit(id, {
          amount: numeric,
          category: 'Credit',
          note: editNote.trim(),
          date: editDate,
          entryType: 'credit',
        })
      } else {
        await onUpdateExpense(id, {
          amount: numeric,
          category: editCategory,
          tag: cleanTags[0] ? cleanTags[0].replace(/^#/, '') : '',
          tags: cleanTags,
          note: editNote.trim(),
          date: editDate,
          entryType: 'expense',
        })
      }
      setEditingEntry(null)
    } finally {
      setSavingEdit(false)
    }
  }

  const handleDeleteCreditItem = (id) => {
    if (typeof onDeleteCredit === 'function') {
      onDeleteCredit(id)
    } else if (typeof onDeleteExpense === 'function') {
      onDeleteExpense(id)
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4 pb-16 md:pb-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">📜 History</h2>
          <p className="text-xs text-zinc-400">
            Swipe right to reveal Delete · Swipe left to reveal Edit
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSectionTab('expenses')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              sectionTab === 'expenses'
                ? 'bg-white text-black'
                : 'bg-zinc-900 text-zinc-300 border border-zinc-800 hover:bg-zinc-800'
            }`}
          >
            💸 Expenses
          </button>
          <button
            type="button"
            onClick={() => setSectionTab('credit')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              sectionTab === 'credit'
                ? 'bg-emerald-400 text-black'
                : 'bg-zinc-900 text-emerald-300 border border-zinc-800 hover:bg-zinc-800'
            }`}
          >
            💰 Credit History ({creditList.length})
          </button>
        </div>
      </div>

      {sectionTab === 'credit' ? (
        <div className="space-y-4">
          <Card className="border-emerald-900/60 bg-zinc-900/80 text-white">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-zinc-400">Total Credit Received</p>
                <p className="text-2xl font-bold text-emerald-400">
                  +₹{totalCredit.toFixed(2)}
                </p>
              </div>
              <span className="text-xs text-zinc-400">
                {creditList.length} {creditList.length === 1 ? 'entry' : 'entries'}
              </span>
            </CardContent>
          </Card>

          {groupedCredits.length === 0 ? (
            <Card className="border-zinc-800 bg-zinc-900/60 text-zinc-400">
              <CardContent className="p-8 text-center text-sm">
                No credit entries recorded yet.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-5">
              {groupedCredits.map((group) => (
                <div key={group.dateKey} className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-semibold tracking-wider text-zinc-400">
                      {formatDateGroupHeader(group.dateKey)}
                    </span>
                    <span className="text-xs font-semibold text-emerald-400">
                      +₹{group.total.toFixed(2)}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {group.items.map((item) => (
                      <SwipeableEntryRow
                        key={item._id || item.id}
                        entry={item}
                        isCredit
                        onOpenEdit={(row) => openEditModal(row, true)}
                        onDeleteEntry={handleDeleteCreditItem}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/60 px-4 py-2.5">
            <span className="text-xs text-zinc-400">
              {selectedTag === 'all' ? 'All expenses' : `#${selectedTag}`}
            </span>
            <span className="text-sm font-bold text-white">
              Total: ₹{filteredTotal.toFixed(2)}
            </span>
          </div>

          {allTags.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedTag('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                  selectedTag === 'all'
                    ? 'bg-white text-black'
                    : 'bg-zinc-900 text-zinc-300 border border-zinc-800 hover:bg-zinc-800'
                }`}
              >
                All ({expenseList.length})
              </button>

              {allTags.map((t) => {
                const count = expenseList.filter((e) => {
                  const cleaned = sanitizeAutoTags(
                    Array.isArray(e.tags) ? e.tags : e.tag ? [e.tag] : [],
                    e.category || ''
                  )
                  return cleaned.some(
                    (tagItem) => normalizeLabel(tagItem) === normalizeLabel(t)
                  )
                }).length
                const active = normalizeLabel(selectedTag) === normalizeLabel(t)
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setSelectedTag(t)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition cursor-pointer ${
                      active
                        ? 'bg-emerald-400 text-black'
                        : 'bg-zinc-900 text-emerald-300 border border-zinc-800 hover:border-emerald-500/40'
                    }`}
                  >
                    #{t} ({count})
                  </button>
                )
              })}
            </div>
          )}

          {groupedExpenses.length === 0 ? (
            <Card className="border-zinc-800 bg-zinc-900/60 text-zinc-400">
              <CardContent className="p-8 text-center text-sm">
                No expenses in this view yet.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-5">
              {groupedExpenses.map((group) => (
                <div key={group.dateKey} className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-semibold tracking-wider text-zinc-400">
                      {formatDateGroupHeader(group.dateKey)}
                    </span>
                    <span className="text-xs font-semibold text-zinc-300">
                      ₹{group.total.toFixed(2)}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {group.items.map((exp) => (
                      <SwipeableEntryRow
                        key={exp._id || exp.id}
                        entry={exp}
                        onOpenPhoto={(url) => setPreviewPhoto(url)}
                        onOpenEdit={(row) => openEditModal(row, false)}
                        onDeleteEntry={onDeleteExpense}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {previewPhoto && (
        <div
          onClick={() => setPreviewPhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-6 sm:p-10"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[82vh] max-w-xl w-full rounded-2xl border border-zinc-700 bg-zinc-900 p-4 shadow-2xl flex flex-col items-center"
          >
            <div className="w-full flex justify-end mb-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setPreviewPhoto(null)}
                className="bg-zinc-800 text-zinc-200 hover:bg-zinc-700 cursor-pointer"
              >
                Close
              </Button>
            </div>
            <img
              src={previewPhoto}
              alt="Receipt preview"
              className="max-h-[68vh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}

      {editingEntry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveEdit}
            className="w-full max-w-md rounded-2xl border border-zinc-700 bg-zinc-900 p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-white">
                {editingEntry._isCredit ? 'Edit Credit' : 'Edit Expense'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                className="text-xs text-zinc-400 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <div>
              <label
                htmlFor="edit-amount"
                className="block text-xs font-medium text-zinc-400 mb-1"
              >
                Amount (₹)
              </label>
              <input
                id="edit-amount"
                type="text"
                inputMode="decimal"
                value={editAmount}
                onChange={handleEditAmountChange}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-lg font-bold text-white outline-none focus:border-white"
              />
            </div>

            {!editingEntry._isCredit && (
              <div>
                <label
                  htmlFor="edit-category"
                  className="block text-xs font-medium text-zinc-400 mb-1"
                >
                  Category
                </label>
                <select
                  id="edit-category"
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none"
                >
                  {[...new Set([editCategory, ...categories].filter(Boolean))].map(
                    (cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    )
                  )}
                </select>
              </div>
            )}

            {!editingEntry._isCredit && (
              <div>
                <label
                  htmlFor="edit-tag"
                  className="block text-xs font-medium text-zinc-400 mb-1"
                >
                  Tag (optional)
                </label>
                <input
                  id="edit-tag"
                  type="text"
                  value={editTag}
                  onChange={(e) => setEditTag(e.target.value)}
                  placeholder="Type or pick one of your tags..."
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none"
                />
                {userCreatedTags.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {userCreatedTags.map((item) => {
                      const active =
                        normalizeLabel(editTag) === normalizeLabel(item)
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setEditTag(active ? '' : item)}
                          className={`px-2 py-0.5 rounded text-[11px] border transition cursor-pointer ${
                            active
                              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                              : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          #{item}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            <div>
              <label
                htmlFor="edit-note"
                className="block text-xs font-medium text-zinc-400 mb-1"
              >
                {editingEntry._isCredit ? 'How / Where Received' : 'Note'}
              </label>
              <input
                id="edit-note"
                type="text"
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                Date
              </label>
              <DatePickerChips value={editDate} onChange={setEditDate} />
            </div>

            <Button
              type="submit"
              disabled={savingEdit}
              className="w-full rounded-xl bg-white py-2.5 text-sm font-semibold text-black hover:bg-zinc-200 disabled:opacity-50 cursor-pointer"
            >
              {savingEdit ? 'Saving changes...' : 'Save Changes'}
            </Button>
          </form>
        </div>
      )}
    </div>
  )
}