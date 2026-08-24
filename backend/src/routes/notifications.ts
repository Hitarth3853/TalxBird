import { Router } from 'express'
import { query, run } from '../db'
import { requireAuth, AuthRequest } from '../middleware/auth'

const router = Router()

router.get('/user/:userId', requireAuth, async (req: AuthRequest, res) => {
  const { userId } = req.params
  if (!req.user || req.user.id !== userId) {
    return res.status(403).json({ message: 'Forbidden' })
  }

  const result = await query('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC', [userId])
  res.json(result)
})

router.patch('/:id/read', requireAuth, async (req: AuthRequest, res) => {
  const { id } = req.params
  if (!req.user) {
    return res.status(403).json({ message: 'Forbidden' })
  }

  const result = await run(
    'UPDATE notifications SET read = 1 WHERE id = ? AND user_id = ?',
    [id, req.user.id]
  )

  if (result.changes === 0) {
    return res.status(404).json({ message: 'Notification not found' })
  }

  const updated = await query('SELECT * FROM notifications WHERE id = ?', [id])
  res.json(updated[0])
})

export default router
