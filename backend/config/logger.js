import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import winston from 'winston'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const logDir = path.resolve(__dirname, '../logs')

if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir, { recursive: true })
}

const { combine, timestamp, errors, json, colorize, printf } = winston.format

const consoleFormat = printf(
  ({ level, message, timestamp: ts, event, userId, ...meta }) => {
    const details = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : ''
    const actor = userId ? ` [user:${userId}]` : ''
    const ev = event ? ` (${event})` : ''
    return `${ts} ${level}${ev}${actor}: ${message}${details}`
  }
)

export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: combine(
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    errors({ stack: true }),
    json()
  ),
  transports: [
    new winston.transports.File({
      filename: path.join(logDir, 'audit.log'),
      level: 'info',
    }),
    new winston.transports.File({
      filename: path.join(logDir, 'error.log'),
      level: 'error',
    }),
  ],
})

if (process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test') {
  logger.add(
    new winston.transports.Console({
      format: combine(
        colorize(),
        timestamp({ format: 'HH:mm:ss' }),
        consoleFormat
      ),
    })
  )
}

export const auditLog = (event, payload = {}) => {
  logger.info(payload.message || event, {
    event,
    ...payload,
  })
}