let nextBookId = 4
export function allocateId() {
  return nextBookId++
}

export const shelf = [
  { id: 1, title: "小王子", author: '圣埃克苏佩里' },
  { id: 2, title: "呐喊", author: '鲁迅' },
  { id: 3, title: "边城", author: '沈从文' },
]