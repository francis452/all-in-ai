import { pgTable, text, uuid, timestamp } from 'drizzle-orm/pg-core'

export const cases = pgTable('cases', {
  code: text('code').primaryKey(),
  requirement: text('requirement').notNull(),
  evidence: text('evidence').notNull(),
  draft: text('draft').notNull()
})

export const reviews = pgTable('reviews', {
  requestId: uuid('request_id').primaryKey(),
  caseCode: text('case_code').notNull().references(() => cases.code),
  verdict: text('verdict').notNull(),
  reason: text('reason').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
})

export const events = pgTable('review_events', {
  requestId: uuid('request_id').primaryKey().references(() => reviews.requestId),
  action: text('action').notNull()
})
