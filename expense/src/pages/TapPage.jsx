import React, { useState, useRef, useMemo, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { compressImageFile } from '@/lib/receiptImage'
import DatePickerChips from '@/components/DatePickerChips'
import {
  getRelativeDateString,
  formatCategoryWithEmoji,
  normalizeLabel,
  sanitizeAutoTags,
} from '@/lib/utils'

export default function TapPage({
  categories = [],
  expenses = [],
  onAddExpense,
  onScanAndSave,
}) {
  const [entryType, setEntryType] = useState('expense') // 'expense' | 'credit'
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState(categories[0] || 'Food')
  const [tag, setTag] = useState('')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(() => getRelativeDateString(0))
  const [photoFile, setPhotoFile] = useState(null)
  const [saving, setSaving] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const fileInputRef = useRef(null)

  const isCredit = entryType === 'credit'

  useEffect(() => {
    if (categories.length && !categories.includes(category)) {
      setCategory(categories[0])
    }
  }, [categories, category])

  // At most 2 user-created tag recommendations (excluding active category)
  const recentTags = useMemo(() => {
    const stats = new Map()
    const activeCatKey = normalizeLabel(category)

    expenses.forEach((exp, index) => {
      if (exp?.entryType === 'credit' || exp?.type === 'credit') return
      const cleaned = sanitizeAutoTags(
        Array.isArray(exp.tags) ? exp.tags : exp.tag ? [exp.tag] : [],
        exp.category || ''
      )
      cleaned.forEach((t) => {
        const bare = t.replace(/^#/, '')
        const key = normalizeLabel(bare)
        if (!key || key === activeCatKey) return
        const existing = stats.get(key)
        if (existing) {
          existing.count += 1
        } else {
          stats.set(key, { label: bare, count: 1, order: index })
        }
      })
    })

    const sorted = Array.from(stats.values()).sort(
      (a, b) => b.count - a.count || a.order - b.order
    )

    const query = normalizeLabel(tag)
    const filtered = query
      ? sorted.filter((item) => normalizeLabel(item.label).includes(query))
      : sorted

    return filtered.slice(0, 2)
  }, [expenses, tag, category])

  const handleAmountChange = (e) => {
    const raw = e.target.value
    if (/^\d*\.?\d{0,2}$/.test(raw)) {
      setAmount(raw)
    }
  }

  const toggleEntryType = () => {
    setEntryType((prev) => (prev === 'expense' ? 'credit' : 'expense'))
    setStatusMsg('')
  }

  const resetForm = () => {
    setAmount('')
    setTag('')
    setNote('')
    setDate(getRelativeDateString(0))
    setPhotoFile(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const buildIsoDate = (dateStr) => {
    if (!dateStr) return new Date().toISOString()
    const [y, m, d] = dateStr.split('-').map(Number)
    const now = new Date()
    return new Date(
      y,
      (m || 1) - 1,
      d || 1,
      now.getHours(),
      now.getMinutes(),
      now.getSeconds()
    ).toISOString()
  }

  // Standard Save: saves expense or credit (+ optional photo memory, never calls AI)
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (saving || scanning) return

    const numeric = Number(amount)
    if (!amount || Number.isNaN(numeric) || numeric <= 0) {
      setStatusMsg('Enter an amount greater than 0.')
      return
    }

    const activeCategory = isCredit ? 'Credit' : category || categories[0] || 'General'
    const cleanTags = isCredit ? [] : sanitizeAutoTags(tag ? [tag] : [], activeCategory)
    const primaryTag = cleanTags[0] ? cleanTags[0].replace(/^#/, '') : ''

    setSaving(true)
    setStatusMsg('')
    try {
      const optimizedPhoto =
        !isCredit && photoFile ? await compressImageFile(photoFile) : null

      const result = await onAddExpense(
        {
          amount: numeric,
          category: activeCategory,
          tag: primaryTag,
          tags: cleanTags,
          note: note.trim(),
          date: buildIsoDate(date),
          entryType,
        },
        optimizedPhoto
      )

      resetForm()
      setStatusMsg(
        result?.pendingSync
          ? 'Saved offline — will sync when online.'
          : isCredit
            ? 'Credit saved!'
            : 'Saved!'
      )
      setTimeout(() => setStatusMsg(''), 2500)
    } catch (err) {
      setStatusMsg(err.message || 'Failed to save entry')
    } finally {
      setSaving(false)
    }
  }

  // Explicit Analyze & Add: uses AI only when this button is clicked
  const handleAnalyzeAndAdd = async () => {
    if (!photoFile || scanning || saving || !onScanAndSave) return

    setScanning(true)
    setStatusMsg('')
    try {
      const optimizedPhoto = await compressImageFile(photoFile)
      const saved = await onScanAndSave(optimizedPhoto, buildIsoDate(date))
      resetForm()
      setStatusMsg(`Analyzed & saved ₹${saved.amount} (${saved.category})`)
      setTimeout(() => setStatusMsg(''), 3000)
    } catch (err) {
      setStatusMsg(err.message || 'Could not analyze image')
    } finally {
      setScanning(false)
    }
  }

  const busy = saving || scanning

  return (
    <div className="max-w-lg mx-auto space-y-4 pb-16 md:pb-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-semibold text-white">
          {isCredit ? '💰 Add Credit' : '➕ Add Expense'}
        </h2>

        {/* Single toggle button: starts on Expense, flips to Credit and back */}
        <button
          type="button"
          onClick={toggleEntryType}
          className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
            isCredit
              ? 'bg-emerald-400 text-black border-emerald-300 hover:bg-emerald-300'
              : 'bg-zinc-900 text-white border-zinc-700 hover:bg-zinc-800'
          }`}
        >
          {isCredit ? 'Mode: Credit ⇄' : 'Mode: Expense ⇄'}
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4 sm:p-5 space-y-5"
      >
        {/* Amount */}
        <div>
          <label
            htmlFor="tap-amount"
            className="block text-xs font-medium text-zinc-400 mb-1.5"
          >
            Amount (₹)
          </label>
          <input
            id="tap-amount"
            type="text"
            inputMode="decimal"
            value={amount}
            onChange={handleAmountChange}
            placeholder="0"
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-4 py-3 text-2xl font-bold text-white outline-none focus:border-white"
          />
        </div>

        {/* Category (Expense mode only) */}
        {!isCredit && (
          <div>
            <span className="block text-xs font-medium text-zinc-400 mb-2">
              Category
            </span>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                    category === cat
                      ? 'bg-white text-black'
                      : 'bg-zinc-800/90 text-zinc-300 hover:bg-zinc-700'
                  }`}
                >
                  {formatCategoryWithEmoji(cat)}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tag (Expense mode only, up to 2 recent recommendations) */}
        {!isCredit && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="tap-tag"
                className="text-xs font-medium text-zinc-400"
              >
                Tag
              </label>
              {recentTags.length > 0 && (
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-zinc-500">Recent:</span>
                  {recentTags.map((item) => {
                    const active =
                      normalizeLabel(tag) === normalizeLabel(item.label)
                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => setTag(active ? '' : item.label)}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-medium border transition cursor-pointer ${
                          active
                            ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                            : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
                        }`}
                      >
                        #{item.label}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
            <input
              id="tap-tag"
              type="text"
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              placeholder="Optional tag..."
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-zinc-500"
            />
          </div>
        )}

        {/* Note & Today/Yesterday/Custom Date Chips */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label
              htmlFor="tap-note"
              className="block text-xs font-medium text-zinc-400 mb-1.5"
            >
              {isCredit ? 'How / Where Received' : 'Note'}
            </label>
            <input
              id="tap-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                isCredit ? 'e.g. Salary, UPI refund...' : 'e.g. Lunch, Fuel...'
              }
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-zinc-500"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-zinc-400 mb-1.5">
              Date
            </span>
            <DatePickerChips value={date} onChange={setDate} />
          </div>
        </div>

        {/* Photo attachment + optional Analyze & Add button (Expense mode only) */}
        {!isCredit && (
          <div className="rounded-xl border border-zinc-800/90 bg-zinc-950/60 p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="tap-photo"
                className="text-xs font-medium text-zinc-400"
              >
                Photo (optional)
              </label>
              {photoFile && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleAnalyzeAndAdd}
                  disabled={busy}
                  className="h-7 px-2.5 text-[11px] font-semibold border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 hover:text-emerald-200 cursor-pointer"
                >
                  {scanning ? 'Analyzing...' : 'Analyze & Add'}
                </Button>
              )}
            </div>

            <input
              id="tap-photo"
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
              className="block w-full text-xs text-zinc-400 file:mr-3 file:rounded-lg file:border-0 file:bg-zinc-800 file:px-3 py-1 file:text-xs file:font-medium file:text-white hover:file:bg-zinc-700"
            />
          </div>
        )}

        {statusMsg && (
          <p role="status" className="text-xs text-emerald-400">
            {statusMsg}
          </p>
        )}

        <Button
          type="submit"
          disabled={busy}
          className={`w-full rounded-xl py-3 text-sm font-semibold disabled:opacity-50 cursor-pointer ${
            isCredit
              ? 'bg-emerald-400 text-black hover:bg-emerald-300'
              : 'bg-white text-black hover:bg-zinc-200'
          }`}
        >
          {saving
            ? 'Saving...'
            : isCredit
              ? 'Save Credit'
              : 'Save Expense'}
        </Button>
      </form>
    </div>
  )
}