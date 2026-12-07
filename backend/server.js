import 'dotenv/config'
import mongoose from 'mongoose'
import app from './app.js'

import dns from 'node:dns'
dns.setServers(['8.8.8.8', '1.1.1.1'])

const PORT = process.env.PORT || 5000
const MONGO_URI = process.env.MONGO_URI

const startServer = async () => {
  try {
    if (!MONGO_URI) {
      throw new Error('MONGO_URI is missing in backend/.env')
    }

    await mongoose.connect(MONGO_URI)
    console.log('MongoDB Atlas connected')

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`)
    })
  } catch (error) {
    console.error('Server startup failed:', error.message)
    process.exit(1)
  }
}

startServer()