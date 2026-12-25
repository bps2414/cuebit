import { ROUND_CHOICES } from '../shared/types.ts'
import { FEATURED } from '../shared/featured.ts'
import { cleanSettings } from './room.ts'
import { parsePlaylistId } from './youtube.ts'

export { Playlist } from './playlist.ts'
export { Room } from './room.ts'

const LETTERS = 'BCDFGHJKLMNPQRSTVWXZ'
const fail = (error: string, status = 400) => Response.json({ error }, { status })

async function route(req: Request, env: Env): Promise<Response> {
  const { pathname } = new URL(req.url)
  const path = pathname.split('/').slice(2)
  const at = `${req.method} ${path[0]}/${path.length}`

  if (req.method === 'POST') {
    const { success } = await env.LIMITER.limit({ key: req.headers.get('cf-connecting-ip') ?? 'local' })
    if (!success) return fail('Calma aí, muitos pedidos seguidos. Espere um minuto.', 429)
    if (Number(req.headers.get('content-length') ?? 0) > 20_000) return fail('Pedido grande demais.', 413)
  }

  switch (at) {
    case 'GET featured/1': {
      const lists = await Promise.all(Object.keys(FEATURED).map((id) => env.PLAYLISTS.getByName(id).load(id)))
      return Response.json(lists.filter((l) => !('error' in l)))
    }
    case 'POST playlists/1': {
      const body = (await req.json()) as { url?: unknown }
      const parsed = parsePlaylistId(String(body?.url ?? ''))
      if ('error' in parsed) return fail(parsed.error)
      const list = await env.PLAYLISTS.getByName(parsed.id).load(parsed.id)
      return 'error' in list ? fail(list.error, 422) : Response.json(list)
    }
    case 'GET playlists/2': {
      const parsed = parsePlaylistId(path[1]!)
      if ('error' in parsed) return fail(parsed.error)
      const list = await env.PLAYLISTS.getByName(parsed.id).detail()
      return list ? Response.json(list) : fail('Playlist não carregada.', 404)
    }
    case 'POST rooms/1': {
      const body = (await req.json()) as Record<string, unknown>
      const pid = String(body?.pid ?? '')
      if (!/^[\w-]{16,64}$/.test(pid)) return fail('Recarregue a página e tente de novo.')
      const solo = body.solo === true
      const strings = Array.isArray(body.lists) ? body.lists.map(String).slice(0, 12) : []
      const avoid = Array.isArray(body.avoid) ? body.avoid.map(String).slice(-200) : []
      const settings = cleanSettings(
        { mode: 'classico', rounds: ROUND_CHOICES[1]!, seconds: 15, sound: 'all' },
        body.settings as object | undefined,
        solo,
      )
      for (let attempt = 0; attempt < 5; attempt++) {
        const bytes = crypto.getRandomValues(new Uint8Array(4))
        const code = [...bytes].map((b) => LETTERS[b % LETTERS.length]).join('')
        if (await env.ROOMS.getByName(code).create({ code, solo, pid, lists: strings, settings, avoid })) return Response.json({ code })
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
      const info = path.length === 2 ? await room.info() : null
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
