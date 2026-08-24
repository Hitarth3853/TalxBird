import { Request, Response, NextFunction } from 'express'
import { verifyToken } from '../utils'

export interface AuthRequest extends Request {
  user?: {
    id: string
    role: 'applicant' | 'recruiter'
  }
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authorization header missing or invalid' })
  }

  const token = authHeader.split(' ')[1]
  const payload = verifyToken(token)

  if (!payload || typeof payload === 'string') {
    return res.status(401).json({ message: 'Invalid or expired token' })
  }

  req.user = payload as { id: string; role: 'applicant' | 'recruiter' }
  next()
}
