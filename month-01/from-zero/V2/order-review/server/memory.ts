import { randomUUID } from 'node:crypto'

type Entry = {
  caseCode: string
  verdict: string
  reason: string
}
const rows: (Entry & { requestId: string })[] = []

export function list() {
  return rows
}

export function insert(data: Entry) {
  const review = { ...data, requestId: randomUUID() }
  rows.unshift(review)
  return review
}
