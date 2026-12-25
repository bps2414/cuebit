export const norm = (s: string) => {
  const base = s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  const words = (t: string) => t.replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  const short = words(base.replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/\s(feat|ft|part)\b.*/, ''))
  return short || words(base)
}
