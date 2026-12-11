import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import userRouter from './route/userRouter.js'
import expenseRouter from './route/expenseRouter.js'
import aiRouter from './route/aiRouter.js'
import { logger } from './config/logger.js'

const app = express()

app.set('trust proxy', 1)

const normalizeOrigin = (url = '') => url.trim().replace(/\/+$/, '')

const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:8080',
  'https://expense-tracker-jarvis-a633.vercel.app',
  process.env.CLIENT_URL,
  process.env.FRONTEND_URL,
]
  .map(normalizeOrigin)
  .filter(Boolean)

const isVercelOrigin = (origin) =>
  /^https:\/\/(?:[a-z0-9-]+\.)+vercel\.app$/i.test(normalizeOrigin(origin))

app.use(
  cors({
    origin(origin, callback) {
      if (
        !origin ||
        allowedOrigins.includes(normalizeOrigin(origin)) ||
        isVercelOrigin(origin)
      ) {
        return callback(null, true)
      }
      const err = new Error(`Not allowed by CORS: ${origin}`)
      err.statusCode = 403
      return callback(err)
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
)

app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))
app.use(cookieParser())

app.get('/api/health', (_req, res) => {
  res.status(200).json({ success: true, status: 'ok' })
})

app.use('/api/users', userRouter)
app.use('/api/expenses', expenseRouter)
app.use('/api/ai', aiRouter)

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  })
})

app.use((err, req, res, _next) => {
  logger.error(err.message || 'Unhandled server error', {
    event: 'server.error',
    userId: req.user?._id?.toString() || null,
    method: req.method,
    path: req.originalUrl,
    statusCode: err.statusCode || 500,
    stack: err.stack,
  })

  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  })
})

export default app