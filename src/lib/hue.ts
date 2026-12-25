/** A colour per round that says nothing about the song: it only depends on the round's number. */
export const roundHue = (round: number) => (285 + round * 67) % 360
