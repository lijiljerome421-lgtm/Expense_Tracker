import { Router } from 'express'
import {
  registerUser,
  loginUser,
  getMe,
  logoutUser,
} from '../controller/userController.js'
import { protect } from '../middleware/authMiddleware.js'

const router = Router()

router.post('/register', registerUser)
router.post('/login', loginUser)
router.get('/me', protect, getMe)
router.post('/logout', logoutUser)

export default router