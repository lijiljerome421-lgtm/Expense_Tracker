import { Router } from 'express'
import { protect } from '../middleware/authMiddleware.js'
import {
  getExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
  scanAndSaveExpense,
} from '../controller/expenseController.js'
import { uploadImage } from '../middleware/uploadMiddleware.js'

const router = Router()

router
  .route('/')
  .get(protect, getExpenses)
  .post(protect, uploadImage.single('photo'), createExpense)

router.post('/scan-save', protect, uploadImage.single('photo'), scanAndSaveExpense)

router
  .route('/:id')
  .put(protect, uploadImage.single('photo'), updateExpense)
  .delete(protect, deleteExpense)

export default router