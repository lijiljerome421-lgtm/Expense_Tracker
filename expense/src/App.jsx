import React, { useState, useEffect, useCallback } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { authAPI } from '@/service/authAPI'
import { expenseAPI } from '@/service/expenseAPI'
import Layout from '@/components/Layout'
import ErrorBoundary from '@/components/ErrorBoundary'
import LoginPage from '@/pages/LoginPage'
import SignupPage from '@/pages/SignupPage'
import TapPage from '@/pages/TapPage'
import HistoryPage from '@/pages/HistoryPage'
import AnalyticsPage from '@/pages/AnalyticsPage'
import TagAnalyticsPage from '@/pages/TagAnalyticsPage'
import SettingsPage from '@/pages/SettingsPage'
import { normalizeLabel, sanitizeAutoTags } from '@/lib/utils'

const OFFLINE_QUEUE_KEY = 'expense_tracker_offline_queue_v1'
const CATEGORIES_KEY = 'expense_tracker_categories_v1'
const DEFAULT_CATEGORIES = [
  'Food',
  'Transport',
  'Shopping',
  'Bills',
  'Entertainment',
  'Health',
  'Personal',
  'Snacks',
  'Other',
]

const readQueue = () => {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

const writeQueue = (queue) => {
  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue))
  } catch {
    // Ignore storage quota errors
  }
}

const dataUrlToFile = (dataUrl, filename = 'receipt.jpg') => {
  if (!dataUrl || !dataUrl.startsWith('data:')) return null
  const [header, base64] = dataUrl.split(',')
  const mimeMatch = header.match(/data:(.*?);base64/)
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg'
  const binary = atob(base64)
  const len = binary.length
  const bytes = new Uint8Array(len)
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new File([bytes], filename, { type: mime })
}

const fileToDataUrl = (file) =>
  new Promise((resolve) => {
    if (!file) return resolve('')
    const reader = new FileReader()
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '')
    reader.onerror = () => resolve('')
    reader.readAsDataURL(file)
  })

export default function App() {
  const [user, setUser] = useState(null)
  const [authChecking, setAuthChecking] = useState(true)
  const [expenses, setExpenses] = useState([])
  const [categories, setCategories] = useState(() => {
    try {
      const saved = localStorage.getItem(CATEGORIES_KEY)
      const parsed = saved ? JSON.parse(saved) : null
      return Array.isArray(parsed) && parsed.length ? parsed : DEFAULT_CATEGORIES
    } catch {
      return DEFAULT_CATEGORIES
    }
  })
  const [loadingExpenses, setLoadingExpenses] = useState(false)
  const [apiError, setApiError] = useState('')
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  )

  useEffect(() => {
    try {
      localStorage.setItem(CATEGORIES_KEY, JSON.stringify(categories))
    } catch {
      // Ignore storage errors
    }
  }, [categories])

  const handleAddCategory = useCallback((newCat) => {
    const trimmed = String(newCat || '').trim()
    if (!trimmed) return
    setCategories((prev) =>
      prev.some((c) => normalizeLabel(c) === normalizeLabel(trimmed))
        ? prev
        : [...prev, trimmed]
    )
  }, [])

  const handleDeleteCategory = useCallback((catToDelete) => {
    setCategories((prev) => prev.filter((c) => c !== catToDelete))
  }, [])

  const loadExpensesWithPending = useCallback(async () => {
    setLoadingExpenses(true)
    setApiError('')
    try {
      const dbExpenses = await expenseAPI.getAll()
      const pending = readQueue().map((q) => ({
        id: q.tempId,
        amount: q.amount,
        category: q.category,
        tag: q.tag || '',
        tags: q.tags || [],
        note: q.note,
        date: q.date,
        entryType: q.entryType || 'expense',
        photoUrl: q.photoDataUrl || '',
        pendingSync: true,
      }))
      setExpenses([...pending, ...dbExpenses])
    } catch (err) {
      const pending = readQueue().map((q) => ({
        id: q.tempId,
        amount: q.amount,
        category: q.category,
        tag: q.tag || '',
        tags: q.tags || [],
        note: q.note,
        date: q.date,
        entryType: q.entryType || 'expense',
        photoUrl: q.photoDataUrl || '',
        pendingSync: true,
      }))
      setExpenses(pending)
      setApiError(err?.response?.data?.message || err.message || 'Failed to load expenses')
    } finally {
      setLoadingExpenses(false)
    }
  }, [])

  const syncOfflineQueue = useCallback(async () => {
    if (!user) return
    const queue = readQueue()
    if (!queue.length) return

    const remaining = []
    let syncedAny = false

    for (const item of queue) {
      try {
        const photoFile = item.photoDataUrl
          ? dataUrlToFile(item.photoDataUrl, item.photoName || 'receipt.jpg')
          : null

        const saved = await expenseAPI.create(
          {
            amount: item.amount,
            category: item.category,
            tag: item.tag || '',
            tags: item.tags || [],
            note: item.note,
            date: item.date,
            entryType: item.entryType || 'expense',
          },
          photoFile
        )

        if (saved) {
          syncedAny = true
          setExpenses((prev) => [
            saved,
            ...prev.filter((e) => (e._id || e.id) !== item.tempId),
          ])
        }
      } catch {
        remaining.push(item)
      }
    }

    writeQueue(remaining)
    if (syncedAny) {
      await loadExpensesWithPending()
    }
  }, [user, loadExpensesWithPending])

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const me = await authAPI.getMe()
        if (active) setUser(me)
      } catch {
        if (active) setUser(null)
      } finally {
        if (active) setAuthChecking(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (user) {
      loadExpensesWithPending().then(() => {
        if (navigator.onLine) syncOfflineQueue()
      })
    } else {
      setExpenses([])
    }
  }, [user, loadExpensesWithPending, syncOfflineQueue])

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true)
      syncOfflineQueue()
    }
    const handleOffline = () => {
      setIsOnline(false)
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [syncOfflineQueue])

  const handleAuthSuccess = (authedUser) => {
    setApiError('')
    setUser(authedUser)
  }

  const handleLogout = async () => {
    try {
      await authAPI.logout()
    } catch {
      // Ignore logout request error and clear local state
    }
    setUser(null)
    setExpenses([])
  }

  // Pure save (+ optional photo memory, never calls AI)
  const handleAddExpense = async (newExpense, photoFile = null) => {
    setApiError('')
    const entryType = newExpense.entryType === 'credit' ? 'credit' : 'expense'
    const isCredit = entryType === 'credit'
    const categoryVal = isCredit ? 'Credit' : newExpense.category
    const cleanTags = isCredit
      ? []
      : sanitizeAutoTags(
          Array.isArray(newExpense.tags)
            ? newExpense.tags
            : newExpense.tag
              ? [newExpense.tag]
              : [],
          categoryVal
        )
    const normalizedTag = cleanTags[0] ? cleanTags[0].replace(/^#/, '') : ''

    const payload = {
      ...newExpense,
      category: categoryVal,
      tag: normalizedTag,
      tags: cleanTags,
      entryType,
    }

    if (!navigator.onLine) {
      const tempId = `offline_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
      const photoDataUrl = photoFile ? await fileToDataUrl(photoFile) : ''
      const queueItem = {
        tempId,
        amount: payload.amount,
        category: payload.category,
        tag: payload.tag,
        tags: payload.tags,
        note: payload.note || '',
        date: payload.date || new Date().toISOString(),
        entryType,
        photoDataUrl,
        photoName: photoFile?.name || 'receipt.jpg',
      }
      writeQueue([queueItem, ...readQueue()])

      const localEntry = {
        id: tempId,
        amount: queueItem.amount,
        category: queueItem.category,
        tag: queueItem.tag,
        tags: queueItem.tags,
        note: queueItem.note,
        date: queueItem.date,
        entryType,
        photoUrl: photoDataUrl,
        pendingSync: true,
      }
      setExpenses((prev) => [localEntry, ...prev])
      return localEntry
    }

    try {
      const saved = await expenseAPI.create(payload, photoFile)
      const mergedSaved = {
        ...saved,
        entryType: saved?.entryType || entryType,
      }
      setExpenses((prev) => [mergedSaved, ...prev])
      return mergedSaved
    } catch (err) {
      const isNetworkOrTimeout = !err?.response
      if (isNetworkOrTimeout) {
        const tempId = `offline_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
        const photoDataUrl = photoFile ? await fileToDataUrl(photoFile) : ''
        const queueItem = {
          tempId,
          amount: payload.amount,
          category: payload.category,
          tag: payload.tag,
          tags: payload.tags,
          note: payload.note || '',
          date: payload.date || new Date().toISOString(),
          entryType,
          photoDataUrl,
          photoName: photoFile?.name || 'receipt.jpg',
        }
        writeQueue([queueItem, ...readQueue()])
        const localEntry = {
          id: tempId,
          amount: queueItem.amount,
          category: queueItem.category,
          tag: queueItem.tag,
          tags: queueItem.tags,
          note: queueItem.note,
          date: queueItem.date,
          entryType,
          photoUrl: photoDataUrl,
          pendingSync: true,
        }
        setExpenses((prev) => [localEntry, ...prev])
        return localEntry
      }

      const message =
        err?.response?.data?.message || err.message || 'Failed to save expense'
      setApiError(message)
      throw new Error(message)
    }
  }

  // Explicit Analyze & Add: calls Gemini receipt extraction + Cloudinary + MongoDB save
  const handleScanAndSaveExpense = async (photoFile, date = '') => {
    setApiError('')
    try {
      const saved = await expenseAPI.scanAndSave(photoFile, categories, date)
      setExpenses((prev) => [
        { ...saved, entryType: saved?.entryType || 'expense' },
        ...prev,
      ])
      return saved
    } catch (err) {
      const message =
        err?.response?.data?.message || err.message || 'Failed to analyze and save receipt'
      setApiError(message)
      throw new Error(message)
    }
  }

  const handleUpdateExpense = async (id, updatedFields) => {
    setApiError('')
    const targetCategory = updatedFields.category ?? ''
    const cleanTags =
      updatedFields.tags !== undefined || updatedFields.tag !== undefined
        ? sanitizeAutoTags(
            Array.isArray(updatedFields.tags)
              ? updatedFields.tags
              : updatedFields.tag
                ? [updatedFields.tag]
                : [],
            targetCategory
          )
        : undefined

    const normalizedFields = {
      ...updatedFields,
      ...(cleanTags !== undefined
        ? {
            tags: cleanTags,
            tag: cleanTags[0] ? cleanTags[0].replace(/^#/, '') : '',
          }
        : {}),
    }

    if (String(id).startsWith('offline_')) {
      const updatedQueue = readQueue().map((q) =>
        q.tempId === id ? { ...q, ...normalizedFields } : q
      )
      writeQueue(updatedQueue)
      setExpenses((prev) =>
        prev.map((e) => ((e._id || e.id) === id ? { ...e, ...normalizedFields } : e))
      )
      return
    }

    try {
      const updated = await expenseAPI.update(id, normalizedFields)
      setExpenses((prev) =>
        prev.map((e) => ((e._id || e.id) === id ? { ...e, ...updated } : e))
      )
    } catch (err) {
      const message =
        err?.response?.data?.message || err.message || 'Failed to update expense'
      setApiError(message)
      throw new Error(message)
    }
  }

  // Instant optimistic delete so UI never lags on delete
  const handleDeleteExpense = async (id) => {
    setApiError('')
    const previousExpenses = expenses
    setExpenses((prev) => prev.filter((e) => (e._id || e.id) !== id))

    if (String(id).startsWith('offline_')) {
      writeQueue(readQueue().filter((q) => q.tempId !== id))
      return
    }

    try {
      await expenseAPI.remove(id)
    } catch (err) {
      setExpenses(previousExpenses)
      const message =
        err?.response?.data?.message || err.message || 'Failed to delete expense'
      setApiError(message)
    }
  }

  if (authChecking) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-200 flex items-center justify-center text-sm">
        Checking session...
      </div>
    )
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/signup" element={<SignupPage onAuthSuccess={handleAuthSuccess} />} />
        <Route path="*" element={<LoginPage onAuthSuccess={handleAuthSuccess} />} />
      </Routes>
    )
  }

  return (
    <Routes>
      <Route
        element={
          <Layout
            user={user}
            onLogout={handleLogout}
            isOnline={isOnline}
            apiError={apiError}
          />
        }
      >
        <Route
          path="/"
          element={
            <ErrorBoundary>
              <TapPage
                categories={categories}
                expenses={expenses}
                onAddExpense={handleAddExpense}
                onScanAndSave={handleScanAndSaveExpense}
              />
            </ErrorBoundary>
          }
        />
        <Route
          path="/history"
          element={
            <ErrorBoundary>
              <HistoryPage
                expenses={expenses}
                categories={categories}
                loading={loadingExpenses}
                onUpdateExpense={handleUpdateExpense}
                onDeleteExpense={handleDeleteExpense}
              />
            </ErrorBoundary>
          }
        />
        <Route
          path="/analytics"
          element={
            <ErrorBoundary>
              <AnalyticsPage expenses={expenses} />
            </ErrorBoundary>
          }
        />
        <Route
          path="/analytics/tag/:tagParam"
          element={
            <ErrorBoundary>
              <TagAnalyticsPage expenses={expenses} />
            </ErrorBoundary>
          }
        />
        <Route
          path="/settings"
          element={
            <ErrorBoundary>
              <SettingsPage
                categories={categories}
                setCategories={setCategories}
                onAddCategory={handleAddCategory}
                onDeleteCategory={handleDeleteCategory}
              />
            </ErrorBoundary>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}