import { Router } from 'express'
import { askExpenseAssistant } from '../controller/aiController.js'
import { protect } from '../middleware/authMiddleware.js'
import { aiRateLimiter } from '../middleware/rateLimitMiddleware.js'

const router = Router()

router.post('/ask', protect, aiRateLimiter, askExpenseAssistant)

export default router