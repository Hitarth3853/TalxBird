import { Router } from 'express'
import { z } from 'zod'
import crypto from 'crypto'
import { query, run } from '../db'
import { requireAuth, AuthRequest } from '../middleware/auth'

const router = Router()

const applySchema = z.object({
  jobId: z.string().uuid(),
  coverLetter: z.string().min(1),
  resume: z.object({
    fileName: z.string().min(1),
    content: z.string().min(1),
    uploadedAt: z.string().min(1),
  }).optional(),
})

router.post('/', requireAuth, async (req: AuthRequest, res) => {
  const parseResult = applySchema.safeParse(req.body)
  if (!parseResult.success) {
    return res.status(400).json({ errors: parseResult.error.errors })
  }

  if (!req.user || req.user.role !== 'applicant') {
    return res.status(403).json({ message: 'Only applicants can apply' })
  }

  const { jobId, coverLetter, resume } = parseResult.data
  const existing = await query('SELECT id FROM applications WHERE job_id = ? AND applicant_id = ?', [jobId, req.user.id])
  if (existing.length > 0) {
    return res.status(409).json({ message: 'You already applied to this job' })
  }

  const id = crypto.randomUUID()
  await query(
    `INSERT INTO applications (id, job_id, applicant_id, cover_letter, resume)
     VALUES (?, ?, ?, ?, ?)`,
    [id, jobId, req.user.id, coverLetter, resume ? JSON.stringify(resume) : null]
  )

  const inserted = await query('SELECT * FROM applications WHERE id = ?', [id])
  res.status(201).json(inserted[0])
})

router.get('/applicant/:applicantId', async (req, res) => {
  const { applicantId } = req.params
  const result = await query('SELECT * FROM applications WHERE applicant_id = ? ORDER BY applied_at DESC', [applicantId])
  res.json(result)
})

router.get('/job/:jobId', async (req, res) => {
  const { jobId } = req.params
  const result = await query('SELECT * FROM applications WHERE job_id = ? ORDER BY applied_at DESC', [jobId])
  res.json(result)
})

router.patch('/:applicationId', requireAuth, async (req: AuthRequest, res) => {
  const { applicationId } = req.params
  const { status } = req.body

  if (!req.user || req.user.role !== 'recruiter') {
    return res.status(403).json({ message: 'Only recruiters can update application status' })
  }

  const validStatus = ['pending', 'reviewed', 'shortlisted', 'rejected', 'hired'] as const
  if (!validStatus.includes(status)) {
    return res.status(400).json({ message: 'Invalid status value' })
  }

  const result = await run(
    'UPDATE applications SET status = ? WHERE id = ?',
    [status, applicationId]
  )

  if (result.changes === 0) {
    return res.status(404).json({ message: 'Application not found' })
  }

  const updated = await query('SELECT * FROM applications WHERE id = ?', [applicationId])
  res.json(updated[0])
})

export default router
