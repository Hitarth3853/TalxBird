import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { initDb } from './db'
import authRoutes from './routes/auth'
import jobsRoutes from './routes/jobs'
import applicationsRoutes from './routes/applications'
import notificationsRoutes from './routes/notifications'

dotenv.config()

const app = express()
const port = process.env.PORT || 4000

app.use(cors({
  origin: 'http://localhost:3000',
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}))
app.use(express.json())

// Initialize database
initDb().then(() => {
  console.log('Database initialized')
}).catch((err) => {
  console.error('Failed to initialize database:', err)
})

app.use('/api/auth', authRoutes)
app.use('/api/jobs', jobsRoutes)
app.use('/api/applications', applicationsRoutes)
app.use('/api/notifications', notificationsRoutes)

app.get('/', (req, res) => {
  res.json({ message: 'TalxBird backend is running' })
})

app.listen(port, () => {
  console.log(`Backend running on http://localhost:${port}`)
})
