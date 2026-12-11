import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'

export const expenseSchema = z.object({
  amount: z.coerce
    .number({ invalid_type_error: 'Enter a valid amount' })
    .positive('Amount must be greater than ₹0'),
  category: z.string().min(1, 'Please select a category'),
  date: z.string().min(1, 'Date is required'),
  tripTag: z
    .string()
    .max(30, 'Trip tag must be 30 characters or less')
    .optional()
    .or(z.literal('')),
  note: z
    .string()
    .max(100, 'Note must be 100 characters or less')
    .optional()
    .or(z.literal('')),
  type: z.enum(['expense', 'credit']),
})

export const expenseResolver = zodResolver(expenseSchema)

export function formatNewExpense(data) {
  return {
    id: Date.now(),
    amount: data.amount,
    category: data.category,
    note: data.note?.trim() || '',
    tripTag: data.tripTag?.trim().replace(/^#/, '') || '',
    date: data.date,
    type: data.type,
  }
}

export const DEFAULT_CATEGORIES_2 = [
  'Food🍔',
  'Transport🚗',
  'Shopping🛍️',
  'Bills💡',
  'Entertainment🎬',
  'Health🏥',
  'Personal🥷',
  'Snacks🍟',
  'Other',
]

export const SAMPLE_EXPENSES = [
  {
    id: 1,
    amount: 100,
    category: 'Food🍔',
    note: 'Shawarma',
    tripTag: '',
    date: '2026-11-23',
    type: 'expense',
  },
  {
    id: 2,
    amount: 377,
    category: 'Transport🚗',
    note: 'To cbe 170 auto',
    tripTag: 'OotyTrip',
    date: '2026-11-23',
    type: 'expense',
  },
  {
    id: 3,
    amount: 30,
    category: 'Snacks🍟',
    note: 'Munch ooty',
    tripTag: 'OotyTrip',
    date: '2026-11-23',
    type: 'expense',
  },
]