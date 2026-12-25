import type { ListDetail, ListSummary, Settings } from '../../shared/types.ts'
import { FEATURED } from '../../shared/featured.ts'

async function call<T>(path: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api/${path}`, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {})
  } catch {
    throw new Error('Sem conexão. Confira a internet e tente de novo.')
  }
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null
  if (!res.ok || !data) throw new Error(data?.error ?? 'O servidor não respondeu. Tente de novo.')
  return data
}

export const getFeatured = () => call<ListSummary[]>('featured')
export const importList = (url: string) => call<ListSummary>('playlists', { url })
export const getList = (id: string) => call<ListDetail>(`playlists/${id}`)
export const getRoom = (code: string) => call<{ solo: boolean; players: string[] }>(`rooms/${code}`)
export const createRoom = (body: { solo: boolean; pid: string; lists: string[]; settings: Partial<Settings>; avoid: string[] }) =>
  call<{ code: string }>('rooms', body)

export const listName = (l: { id: string; title: string }) => FEATURED[l.id] ?? l.title
