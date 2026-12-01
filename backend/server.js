import dns from 'node:dns/promises'
dns.setServers(['8.8.8.8', '1.1.1.1'])

import 'dotenv/config'
import { connectDB } from './config/db.js'
import app from './app.js'

const PORT = process.env.PORT || 5000

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`)
  })
})