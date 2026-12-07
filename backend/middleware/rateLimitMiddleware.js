import rateLimit, { ipKeyGenerator } from 'express-rate-limit'

export const aiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) =>
    req.user?._id ? `user:${req.user._id}` : ipKeyGenerator(req.ip),
  message: {
    success: false,
    message: 'Too many AI analysis requests. Please wait a few minutes and try again.',
  },
})