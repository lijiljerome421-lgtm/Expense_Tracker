import axios from 'axios'

const FALLBACK_API_URL = import.meta.env.PROD ? '' : 'http://localhost:5000'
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
const ALLOWED_ORIGIN = BASE_URL ? new URL(BASE_URL).origin : null

export const apiClient = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  timeout: 60000,
})

apiClient.interceptors.request.use((config) => {
  try {
    const resolvedBase =
      config.baseURL || BASE_URL || window.location.origin
    const targetUrl = new URL(config.url || '', resolvedBase)

    if (targetUrl.origin !== (ALLOWED_ORIGIN || window.location.origin)) {
      return Promise.reject(
        new Error(`Blocked request to unallowed domain: ${targetUrl.origin}`)
      )
    }

    return config
  } catch {
    return Promise.reject(new Error('Invalid request URL'))
  }
})