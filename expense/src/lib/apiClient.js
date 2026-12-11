import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'
const ALLOWED_ORIGIN = new URL(BASE_URL).origin

export const apiClient = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  timeout: 60000,
})

apiClient.interceptors.request.use((config) => {
  try {
    const resolvedBase = config.baseURL || BASE_URL
    const targetUrl = new URL(config.url || '', resolvedBase)

    if (targetUrl.origin !== ALLOWED_ORIGIN) {
      return Promise.reject(
        new Error(`Blocked request to unallowed domain: ${targetUrl.origin}`)
      )
    }

    return config
  } catch {
    return Promise.reject(new Error('Invalid request URL'))
  }
})