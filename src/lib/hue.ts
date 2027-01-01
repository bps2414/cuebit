import type { ModeId } from '../../shared/modes.ts'
import { topicOf } from './topics.ts'

/** A colour per player, far enough apart to tell twelve people from each other. */
export const roundHue = (n: number) => (285 + n * 67) % 360

const DRIFT = [0, 20, -20, 34, -12]
/** The background: the colour of the category, a little different each round. It only depends on the round's number, so it says nothing about the answer. */
export const stageHue = (mode: ModeId, round: number) => (topicOf(mode).hue + DRIFT[Math.max(0, round) % DRIFT.length]! + 360) % 360
