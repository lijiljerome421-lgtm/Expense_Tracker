import rateLimit, { ipKeyGenerator } from 'express-rate-limit'
import { auditLog } from '../config/logger.js'

export const aiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) =>
    req.user?._id ? `user:${req.user._id}` : ipKeyGenerator(req.ip),
  handler: (req, res, _next, options) => {
    auditLog('ai.rate_limited', {
      message: 'AI rate limit exceeded',
      userId: req.user?._id?.toString() || null,
      ip: req.ip,
    })
    res.status(options.statusCode).json(options.message)
  },
  message: {
    success: false,
    message: 'Too many AI analysis requests. Please wait a few minutes and try again.',
  },
})