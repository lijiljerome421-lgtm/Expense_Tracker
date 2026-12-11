import { apiClient } from '@/lib/apiClient'

export const authAPI = {
  async register({ name, email, password }) {
    const res = await apiClient.post('/api/users/register', {
      name: String(name || '').trim(),
      email: String(email || '').trim().toLowerCase(),
      password,
    })
    return res.data?.user
  },

  async login({ email, password }) {
    const res = await apiClient.post('/api/users/login', {
      email: String(email || '').trim().toLowerCase(),
      password,
    })
    return res.data?.user
  },

  async getMe() {
    const res = await apiClient.get('/api/users/me')
    return res.data?.user
  },

  async logout() {
    await apiClient.post('/api/users/logout')
  },
}