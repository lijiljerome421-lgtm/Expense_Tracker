import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import expenseRouter from './route/expenseRouter.js'
import userRouter from './route/userRouter.js'
import taskRouter from './route/taskRouter.js'
import { errorHandler } from './middleware/errorHandler.js'

const app = express()

app.use(helmet())
app.use(
  cors({
    origin: ['http://localhost:5173', 'http://localhost:3000'],
  })
)
app.use(express.json({ limit: '100kb' }))

app.get('/api/health', (req, res) => {
  res.status(200).json({ success: true, status: 'Backend connected' })
})

app.use('/api/expenses', expenseRouter)
app.use('/api/users', userRouter)
app.use('/api/tasks', taskRouter)

app.use((req, res, next) => {
  res.status(404)
  next(new Error(`Route not found: ${req.originalUrl}`))
})

app.use(errorHandler)

export default app