import { apiClient } from '@/lib/apiClient'

export const aiAPI = {
  async ask(question) {
    const res = await apiClient.post('/api/ai/ask', { question })
    return res.data?.answer || 'No response received.'
  },
}