import axios from 'axios'

const FALLBACK_API_URL = 'https://expense-tracker-8du9.onrender.com'
const configuredApiUrl = import.meta.env.VITE_API_URL?.trim()
const BASE_URL = (() => {
  if (!configuredApiUrl) return FALLBACK_API_URL

  try {
    const url = new URL(configuredApiUrl)
    if (url.protocol === 'http:' || url.protocol === 'https:') {
      return configuredApiUrl
    }
  } catch {
    return FALLBACK_API_URL
  }

  return FALLBACK_API_URL
})()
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