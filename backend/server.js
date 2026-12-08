import dns from 'node:dns'
import dotenv from 'dotenv'
import { connectDB } from './config/db.js'
import app from './app.js'

dns.setServers(['1.1.1.1', '8.8.8.8'])
dotenv.config()

const PORT = process.env.PORT || 5000

const startServer = async () => {
  try {
    await connectDB()
    if (process.env.NODE_ENV !== 'test') {
      app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`)
      })
    }
  } catch (error) {
    console.error('Failed to start server:', error.message)
    if (process.env.NODE_ENV !== 'test') {
      process.exit(1)
    }
  }
}

startServer()