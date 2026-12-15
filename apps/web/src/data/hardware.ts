import type { HardwareSpec } from './types'

// Add a spec only after checking it against the vendor datasheet in the same session.
// Fast-moving parts (Rubin, NVLink 6, newest Apple chips) must be re-checked every time
// a lesson that uses them is edited. Unchecked values: verified: false (UI shows a badge).
export const HARDWARE: HardwareSpec[] = []
