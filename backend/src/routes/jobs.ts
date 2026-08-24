import { Router } from 'express'
import { z } from 'zod'
import crypto from 'crypto'
import { query } from '../db'
import { requireAuth, AuthRequest } from '../middleware/auth'

const router = Router()

const createJobSchema = z.object({
  title: z.string().min(1),
  company: z.string().min(1),
  location: z.string().min(1),
  type: z.string().min(1),
  salary: z.string().min(1),
  department: z.string().min(1),
  description: z.string().min(1),
  requirements: z.array(z.string()).min(1),
  responsibilities: z.array(z.string()).min(1),
  benefits: z.array(z.string()).min(1),
  deadline: z.string().min(1),
})

router.get('/', async (req, res) => {
  const result = await query('SELECT * FROM jobs WHERE status = ? ORDER BY posted_at DESC', ['active'])
  res.json(result)
})

router.get('/recruiter/:recruiterId', async (req, res) => {
  const { recruiterId } = req.params
  const result = await query('SELECT * FROM jobs WHERE recruiter_id = ? ORDER BY posted_at DESC', [recruiterId])
  res.json(result)
})

router.get('/:id', async (req, res) => {
  const { id } = req.params
  const result = await query('SELECT * FROM jobs WHERE id = ?', [id])
  if (result.length === 0) {
    return res.status(404).json({ message: 'Job not found' })
  }
  res.json(result[0])
})

router.post('/', requireAuth, async (req: AuthRequest, res) => {
  const parseResult = createJobSchema.safeParse(req.body)
  if (!parseResult.success) {
    return res.status(400).json({ errors: parseResult.error.errors })
  }

  if (!req.user || req.user.role !== 'recruiter') {
    return res.status(403).json({ message: 'Only recruiters can post jobs' })
  }

  const { title, company, location, type, salary, department, description, requirements, responsibilities, benefits, deadline } = parseResult.data
  
  const id = crypto.randomUUID()
  await query(
    `INSERT INTO jobs (id, recruiter_id, title, company, location, type, salary, department, description, requirements, responsibilities, benefits, deadline, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
    [id, req.user.id, title, company, location, type, salary, department, description, JSON.stringify(requirements), JSON.stringify(responsibilities), JSON.stringify(benefits), deadline]
  )

  const inserted = await query('SELECT * FROM jobs WHERE id = ?', [id])
  res.status(201).json(inserted[0])
})

router.get('/recruiter/:recruiterId', async (req, res) => {
  const { recruiterId } = req.params
  const result = await query('SELECT * FROM jobs WHERE recruiter_id = ? ORDER BY posted_at DESC', [recruiterId])
  res.json(result)
})

export default router
