import { z } from 'zod'

export const input = z.object({
  caseCode: z.string().trim().min(1).max(32),
  verdict: z.enum(['pass', 'fail', 'unknown']),
  reason: z.string().trim().min(1).max(300)
}).strict()
