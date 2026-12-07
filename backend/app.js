import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import userRouter from './route/userRouter.js'
import expenseRouter from './route/expenseRouter.js'
import aiRouter from './route/aiRouter.js'

const app = express()

app.use(helmet())
app.use(
  cors({
    origin: [process.env.CLIENT_URL || 'http://localhost:5173', 'http://localhost:5174'],
    credentials: true,
  })
)
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())

app.use('/api/users', userRouter)
app.use('/api/expenses', expenseRouter)
app.use('/api/ai', aiRouter)

app.use((err, req, res, next) => {
  console.error(err)
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
  })
})

export default app