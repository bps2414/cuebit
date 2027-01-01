/** Never seen first, then whatever was seen the longest ago, each part in no particular order. */
export function freshFirst<T>(list: readonly T[], seen: string[], id: (item: T) => string): T[] {
  const at = new Map(seen.map((s, i) => [s, i]))
  const fresh = list.filter((t) => !at.has(id(t)))
  const old = list.filter((t) => at.has(id(t))).sort((a, b) => at.get(id(a))! - at.get(id(b))!)
  const half = Math.ceil(old.length / 2)
  return [...shuffle(fresh), ...shuffle(old.slice(0, half)), ...shuffle(old.slice(half))]
}

export function shuffle<T>(list: readonly T[]): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j]!, a[i]!]
  }
  return a
}
