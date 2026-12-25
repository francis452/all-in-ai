export default defineCachedEventHandler(() => ({
  time: Date.now()
}), {
  maxAge: 10,
  swr: false,
})