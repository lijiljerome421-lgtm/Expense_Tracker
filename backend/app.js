import express from 'express'
import helmet from 'helmet'
import userRouter from './route/userRouter.js'
import taskRouter from './route/taskRouter.js'
import { errorHandler } from './middleware/errorHandler.js'

const app = express()

app.use(helmet())
app.use(express.json())

app.get('/api/health', (req, res) => {
  res.status(200).json({ success: true, status: 'Server running' })
})

app.use('/api/users', userRouter)
app.use('/api/tasks', taskRouter)

app.use((req, res, next) => {
  res.status(404)
  next(new Error(`Route not found: ${req.originalUrl}`))
})

app.use(errorHandler)

export default app
