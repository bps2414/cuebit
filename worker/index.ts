import { DEFAULT_SETTINGS, type ListSummary } from '../shared/types.ts'
import { FEATURED } from '../shared/featured.ts'
import { cleanLyrics, LYRIC_BYTES } from '../shared/lyrics.ts'
import { cleanSettings, MAX_LISTS } from './room.ts'
import { parseLink } from './sources/index.ts'

export { Playlist } from './playlist.ts'
export { Room } from './room.ts'

/** Shared by every visitor this isolate serves, so the home screen does not wake eight objects each time. */
let featured: { at: number; lists: ListSummary[] } | null = null

const LETTERS = 'BCDFGHJKLNPQRSTVXZ'
const fail = (error: string, status = 400) => Response.json({ error }, { status })

async function route(req: Request, env: Env): Promise<Response> {
  const { pathname } = new URL(req.url)
  const path = pathname.split('/').slice(2)
  const at = `${req.method} ${path[0]}/${path.length}`

  const limiter = req.method === 'POST' ? env.LIMITER : env.READS
  const { success } = await limiter.limit({ key: req.headers.get('cf-connecting-ip') ?? 'local' })
  if (!success) return fail('Calma aí, muitos pedidos seguidos. Espere um minuto.', 429)
  if (req.method === 'POST') {
    const limit = at === 'POST rooms/1' ? 20_000 + LYRIC_BYTES : 20_000
    if (Number(req.headers.get('content-length') ?? 0) > limit) return fail('Pedido grande demais.', 413)
  }

  switch (at) {
    case 'GET featured/1': {
      if (!featured || Date.now() - featured.at > 600_000) {
        const loaded = await Promise.all(Object.keys(FEATURED).map((id) => env.PLAYLISTS.getByName(id).load(id)))
        const lists = loaded.filter((l): l is ListSummary => !('error' in l))
        if (lists.length < loaded.length || lists.some((l) => l.pending)) return Response.json(lists)
        featured = { at: Date.now(), lists }
      }
      return Response.json(featured.lists)
    }
    case 'POST playlists/1': {
      const body = (await req.json()) as { url?: unknown }
      const parsed = await parseLink(String(body?.url ?? '').slice(0, 500))
      if ('error' in parsed) return fail(parsed.error)
      const list = await env.PLAYLISTS.getByName(parsed.id).load(parsed.id)
      return 'error' in list ? fail(list.error, 422) : Response.json(list)
    }
    case 'GET playlists/2': {
      const parsed = await parseLink(path[1]!)
      if ('error' in parsed) return fail(parsed.error)
      const list = await env.PLAYLISTS.getByName(parsed.id).detail()
      return list ? Response.json(list) : fail('Playlist não carregada.', 404)
    }
    case 'POST rooms/1': {
      const body = (await req.json()) as Record<string, unknown>
      const pid = String(body?.pid ?? '')
      if (!/^[\w-]{16,64}$/.test(pid)) return fail('Recarregue a página e tente de novo.')
      const solo = body.solo === true
      const strings = Array.isArray(body.lists) ? body.lists.map(String).slice(0, MAX_LISTS) : []
      const avoid = Array.isArray(body.avoid) ? body.avoid.map(String).slice(-400) : []
      const settings = cleanSettings(
        DEFAULT_SETTINGS,
        body.settings as object | undefined,
        solo,
      )
      const lyrics = settings.mode === 'letras' ? cleanLyrics(body.lyrics ?? []) : []
      if (!lyrics) return fail('Confira os arquivos das letras ou importe menos músicas.')
      if (solo && settings.mode === 'letras' && !lyrics.length) return fail('Adicione as letras das músicas antes de jogar.')
      for (let attempt = 0; attempt < 5; attempt++) {
        const bytes = crypto.getRandomValues(new Uint8Array(4))
        const code = [...bytes].map((b) => LETTERS[b % LETTERS.length]).join('')
        if (await env.ROOMS.getByName(code).create({ code, solo, pid, lists: strings, settings, avoid, lyrics })) return Response.json({ code })
      }
      return fail('Não consegui criar a sala. Tente de novo.', 503)
    }
    case 'GET rooms/2':
    case 'GET rooms/3': {
      const code = path[1]!.toUpperCase()
      if (!/^[A-Z]{4}$/.test(code)) return fail('Código inválido.', 404)
      const room = env.ROOMS.getByName(code)
      if (path[2] === 'ws') {
        if (req.headers.get('upgrade') !== 'websocket') return fail('Esperava WebSocket.', 426)
        return room.fetch(req)
      }
      const info = path.length === 2 ? await room.info(new URL(req.url).searchParams.get('pid') ?? '') : null
      return info ? Response.json(info) : fail('Essa sala não existe ou já fechou.', 404)
    }
  }
  return fail('Rota não encontrada.', 404)
}

export default {
  async fetch(req, env) {
    try {
      return await route(req, env)
    } catch (e) {
      if (e instanceof SyntaxError) return fail('Pedido inválido.')
      console.error(e)
      return fail('Algo quebrou aqui. Tente de novo.', 500)
    }
  },
} satisfies ExportedHandler<Env>
