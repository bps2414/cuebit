import { DurableObject } from 'cloudflare:workers'
import type { ListDetail, ListSummary } from '../shared/types.ts'
import { match, QuotaError } from './deezer.ts'
import { fetchSpotify, isSpotifyId } from './spotify.ts'
import { fetchPlaylist } from './youtube.ts'

const FRESH_MS = 6 * 3600_000
// The free plan allows 50 external subrequests per invocation. A track costs up to 3 and loading
// the playlist itself up to 6, so new tracks stop being picked up at 24.
const CALL_BUDGET = 24
const PARALLEL = 6
/** Bump when matching improves, so earlier misses get another chance. */
const MATCHER = 2

export interface PoolTrack {
  dz: number
  title: string
  artist: string
  cover: string
  vid: string
}
type Meta = { id: string; title: string; at: number; truncated: boolean; matcher?: number }
type Row = { vid: string; title: string; artist: string; seconds: number; tries: number }

/** One per YouTube or Spotify playlist: caches its tracks and their Deezer matches. */
export class Playlist extends DurableObject<Env> {
  private sql = this.ctx.storage.sql
  private working: Promise<void> | null = null
  private loading: Promise<ListSummary | { error: string }> | null = null

  private createTable() {
    this.sql.exec(`CREATE TABLE IF NOT EXISTS tracks (
      vid TEXT PRIMARY KEY, title TEXT, artist TEXT, seconds INTEGER,
      status INTEGER DEFAULT 0, tries INTEGER DEFAULT 0, dz INTEGER, dtitle TEXT, dartist TEXT, cover TEXT)`)
  }

  private get meta() {
    return this.ctx.storage.kv.get<Meta>('meta')
  }

  load(id: string): Promise<ListSummary | { error: string }> {
    this.loading ??= this.doLoad(id).finally(() => (this.loading = null))
    return this.loading
  }

  private async doLoad(id: string): Promise<ListSummary | { error: string }> {
    const meta = this.meta
    if (!meta || Date.now() - meta.at > FRESH_MS) {
      const list = await (isSpotifyId(id) ? fetchSpotify(id) : fetchPlaylist(id)).catch((e) => {
        console.error('import', id, String(e))
        return undefined
      })
      if (list) {
        this.createTable()
        const keep = new Set(list.tracks.map((t) => t.vid))
        const known = new Set(this.sql.exec<{ vid: string }>('SELECT vid FROM tracks').toArray().map((r) => r.vid))
        for (const vid of known) if (!keep.has(vid)) this.sql.exec('DELETE FROM tracks WHERE vid = ?', vid)
        for (const t of list.tracks) {
          if (!known.has(t.vid))
            this.sql.exec('INSERT INTO tracks (vid, title, artist, seconds) VALUES (?, ?, ?, ?)', t.vid, t.title, t.artist, t.seconds)
        }
        this.ctx.storage.kv.put<Meta>('meta', { id, title: list.title, at: Date.now(), truncated: list.truncated, matcher: meta?.matcher })
      } else if (!meta) {
        return list === null
          ? { error: 'Não consegui abrir essa playlist. Confira se ela é pública ou não listada.' }
          : { error: `O ${isSpotifyId(id) ? 'Spotify' : 'YouTube'} não respondeu agora. Tente de novo em instantes.` }
      }
    }
    const current = this.meta!
    if (current.matcher !== MATCHER) {
      this.sql.exec('UPDATE tracks SET status = 0, tries = 0 WHERE status = 2')
      this.ctx.storage.kv.put<Meta>('meta', { ...current, matcher: MATCHER })
    }
    await this.resolve()
    return this.summary()!
  }

  /** Matches one batch of pending tracks and leaves the rest to the alarm. */
  private resolve(): Promise<void> {
    this.working ??= this.batch().finally(() => (this.working = null))
    return this.working
  }

  private async batch() {
    const rows = this.sql
      .exec<Row>('SELECT vid, title, artist, seconds, tries FROM tracks WHERE status = 0 ORDER BY tries, RANDOM() LIMIT ?', CALL_BUDGET)
      .toArray()
    let calls = 0
    let throttled = false
    const worker = async () => {
      while (rows.length && !throttled && calls < CALL_BUDGET) {
        const t = rows.shift()!
        try {
          const { hit, calls: used } = await match(t)
          calls += used
          if (hit)
            this.sql.exec(
              'UPDATE tracks SET status = 1, dz = ?, dtitle = ?, dartist = ?, cover = ? WHERE vid = ?',
              hit.dz, hit.title, hit.artist, hit.cover, t.vid,
            )
          else this.sql.exec('UPDATE tracks SET status = 2 WHERE vid = ?', t.vid)
        } catch (e) {
          calls += 3
          if (e instanceof QuotaError) throttled = true
          else
            this.sql.exec('UPDATE tracks SET tries = tries + 1, status = CASE WHEN tries >= 5 THEN 2 ELSE 0 END WHERE vid = ?', t.vid)
        }
      }
    }
    await Promise.all(Array.from({ length: PARALLEL }, worker))
    if (this.count(0)) await this.ctx.storage.setAlarm(Date.now() + (throttled ? 5000 : 1000))
  }

  async alarm() {
    await this.resolve()
  }

  private count(status: number) {
    return this.sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM tracks WHERE status = ?', status).one().n
  }

  summary(): ListSummary | null {
    const meta = this.meta
    if (!meta) return null
    const ready = this.count(1)
    const pending = this.count(0)
    const covers = this.sql
      .exec<{ cover: string }>('SELECT cover, MIN(rowid) AS r FROM tracks WHERE status = 1 GROUP BY cover ORDER BY r LIMIT 4')
      .toArray()
      .map((r) => r.cover)
    return { id: meta.id, title: meta.title, total: ready + pending + this.count(2), ready, pending, covers, truncated: meta.truncated }
  }

  detail(): ListDetail | null {
    const summary = this.summary()
    if (!summary) return null
    const missed = this.sql.exec<{ title: string; artist: string }>('SELECT title, artist FROM tracks WHERE status = 2').toArray()
    return { ...summary, missed }
  }

  async pool(want: number): Promise<PoolTrack[]> {
    if (!this.meta) return []
    if (this.count(1) < want && this.count(0)) await this.resolve()
    return this.sql
      .exec<{ dz: number; title: string; artist: string; cover: string; vid: string }>(
        'SELECT dz, dtitle AS title, dartist AS artist, cover, vid FROM tracks WHERE status = 1',
      )
      .toArray()
  }
}
