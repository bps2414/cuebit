import type { ListDetail, ListSummary, RoomInfo, Settings } from '../../shared/types.ts'
import { FEATURED } from '../../shared/featured.ts'
import type { LyricEntry } from '../../shared/lyrics.ts'
import { playerId } from './store.ts'

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status = 0,
  ) {
    super(message)
  }
}

async function call<T>(path: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api/${path}`, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {})
  } catch {
    throw new ApiError('Sem conexão. Confira a internet e tente de novo.')
  }
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null
  if (!res.ok || !data) throw new ApiError(data?.error ?? 'O servidor não respondeu. Tente de novo.', res.status)
  return data
}

export const getFeatured = () => call<ListSummary[]>('featured')
export const importList = (url: string) => call<ListSummary>('playlists', { url })
export const getList = (id: string) => call<ListDetail>(`playlists/${id}`)
export const getRoom = (code: string) => call<RoomInfo>(`rooms/${encodeURIComponent(code.trim())}?pid=${playerId}`)
export const createRoom = (body: { solo: boolean; pid: string; lists: string[]; settings: Partial<Settings>; avoid: string[]; lyrics?: LyricEntry[] }) =>
  call<{ code: string }>('rooms', body)

export const listName = (l: { id: string; title: string }) => FEATURED[l.id] ?? l.title
