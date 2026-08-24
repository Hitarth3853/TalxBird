import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { query, run } from '../db'
import { signToken, verifyToken } from '../utils'
import crypto from 'crypto'

const router = Router()

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
})

const registerSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6),
  role: z.enum(['applicant', 'recruiter']),
  profile: z.any().optional(),
})

router.post('/register', async (req, res) => {
  const parseResult = registerSchema.safeParse(req.body)
  if (!parseResult.success) {
    return res.status(400).json({ errors: parseResult.error.errors })
  }

  const { name, email, password, role, profile } = parseResult.data

  const existing = await query('SELECT id FROM users WHERE email = ?', [email])
  if (existing.length > 0) {
    return res.status(409).json({ message: 'Email already registered' })
  }

  const hashedPassword = await bcrypt.hash(password, 10)
  const id = crypto.randomUUID()
  
  await run(
    'INSERT INTO users (id, name, email, password, role, profile) VALUES (?, ?, ?, ?, ?, ?)',
    [id, name, email, hashedPassword, role, profile ? JSON.stringify(profile) : null]
  )

  const user = { id, name, email, role, profile, created_at: new Date().toISOString() }
  const token = signToken({ id: user.id, role: user.role })

  res.status(201).json({ user, token, access_token: token })
})

router.post('/login', async (req, res) => {
  const parseResult = loginSchema.safeParse(req.body)
  if (!parseResult.success) {
    return res.status(400).json({ errors: parseResult.error.errors })
  }

  const { email, password } = parseResult.data
  const result = await query('SELECT id, name, email, password, role, created_at FROM users WHERE email = ?', [email])

  if (result.length === 0) {
    return res.status(401).json({ message: 'Invalid email or password' })
  }

  const user = result[0]
  const isValid = await bcrypt.compare(password, user.password)
  if (!isValid) {
    return res.status(401).json({ message: 'Invalid email or password' })
  }

  const token = signToken({ id: user.id, role: user.role })
  delete user.password

  res.json({ user, token, access_token: token })
})

router.get('/me', async (req, res) => {
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authorization header missing or invalid' })
  }

  const token = authHeader.substring(7)
  const decoded = verifyToken(token)
  if (!decoded) {
    return res.status(401).json({ message: 'Invalid or expired token' })
  }

  const result = await query('SELECT id, name, email, role, created_at, profile FROM users WHERE id = ?', [(decoded as any).id])
  if (result.length === 0) {
    return res.status(404).json({ message: 'User not found' })
  }

  const user = result[0]
  res.json(user)
})

export default router
