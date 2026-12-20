export default defineNuxtPlugin(() => ({
  provide: {
    bookLabel: (id: number) => '编号 ' + String(id).padStart(3, '0')
  }
}))
