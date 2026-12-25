/** A song as the source describes it. Finding a playable clip for it is the catalogue's job (deezer.ts). */
export interface SourceTrack {
  /** Stable id inside the source; also what `songLink` in shared/types.ts turns into a link. */
  vid: string
  title: string
  artist: string
  /** 0 when unknown. */
  seconds: number
}
export interface Collection {
  title: string
  tracks: SourceTrack[]
  /** The source has more tracks than were read. */
  truncated: boolean
}
export type Parsed = { id: string } | { error: string }

/** Somewhere playlists come from. To add one, write a file next to this and list it in index.ts. */
export interface Source {
  name: string
  /** Whether an id returned by `parse` belongs to this source. Ids are 12 to 60 letters, digits, - or _. */
  owns(id: string): boolean
  /** Reads what the player pasted; null when it is not about this source, so the next one can try. */
  parse(input: string): Promise<Parsed | null>
  /** Null when the playlist is missing or private; throws when the site did not answer. */
  fetch(id: string): Promise<Collection | null>
}
