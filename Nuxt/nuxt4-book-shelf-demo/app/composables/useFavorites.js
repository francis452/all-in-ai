export function useFavorites() {
  const ids = useState('favorite-ids', () => [])
  function toggle(id) {
    ids.value = ids.value.includes(id)
      ? ids.value.filter(item => item !== id)
      : [...ids.value, id]
  }
  return {
    ids,
    toggle,
  }
}