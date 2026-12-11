import { apiClient } from '@/lib/apiClient'

export const expenseAPI = {
  async getAll() {
    const res = await apiClient.get('/api/expenses')
    return res.data?.data || []
  },

  async create(expense, photoFile = null) {
    const entryType = expense.entryType === 'credit' ? 'credit' : 'expense'
    const formData = new FormData()
    formData.append('amount', expense.amount)
    formData.append(
      'category',
      expense.category || (entryType === 'credit' ? 'Credit' : 'Other')
    )
    formData.append('tag', expense.tag || '')
    formData.append('note', expense.note || '')
    formData.append('entryType', entryType)
    if (expense.date) formData.append('date', expense.date)
    if (photoFile) formData.append('photo', photoFile)

    const res = await apiClient.post('/api/expenses', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return res.data?.data
  },

  async scanAndSave(photoFile, categories = [], date = '') {
    const formData = new FormData()
    formData.append('photo', photoFile)
    if (categories.length) {
      formData.append('categories', categories.join(','))
    }
    if (date) {
      formData.append('date', date)
    }

    const res = await apiClient.post('/api/expenses/scan-save', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return res.data?.data
  },

  async update(id, updatedFields) {
    const res = await apiClient.put(`/api/expenses/${id}`, updatedFields)
    return res.data?.data
  },

  async remove(id) {
    const res = await apiClient.delete(`/api/expenses/${id}`)
    return res.data
  },
}