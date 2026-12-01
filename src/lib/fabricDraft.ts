// The fabric form's working copy. Amounts stay as the text she typed ("1 1/2") until save;
// they're only read through parseQty.

import type { Fabric, FabricKind } from '../types/fabrics'
import { CUSTOM_PRECUT, DEFAULT_PRECUT, isListedPrecut } from './fabricOptions'
import { formatQty, formatQtyUnit, isWholeNumber, MAX_QTY, parseQty, roundQty } from './fractions'

export interface FabricDraft {
  kind: FabricKind
  /** One of PRECUT_TYPES, or CUSTOM_PRECUT when she types her own in `customType`. */
  precutChoice: string
  customType: string
  name: string
  fabricType: string
  collection: string
  maker: string
  notes: string
  /** Exactly what is in the amount field. */
  qtyText: string
  dateAdded: string
  categoryNames: string[]
}

/** An amount as the form shows it: "1 ½" when it is a whole number of eighths, otherwise "0.333". */
export function qtyToText(n: number): string {
  return isWholeNumber(n * 8) ? formatQty(n) : String(roundQty(n))
}

/** Add fabric: one Charm Pack, added today (prototype `startForm`). */
export function newFabricDraft(today: string): FabricDraft {
  return {
    kind: 'precut',
    precutChoice: DEFAULT_PRECUT,
    customType: '',
    name: '',
    fabricType: '',
    collection: '',
    maker: '',
    notes: '',
    qtyText: '1',
    dateAdded: today,
    categoryNames: [],
  }
}

export function draftFromFabric(f: Fabric): FabricDraft {
  const type = f.precutType ?? ''
  const custom = f.kind === 'precut' && type !== '' && !isListedPrecut(type)
  return {
    kind: f.kind,
    precutChoice: custom ? CUSTOM_PRECUT : type || DEFAULT_PRECUT,
    customType: custom ? type : '',
    name: f.name ?? '',
    fabricType: f.fabricType ?? '',
    collection: f.collection ?? '',
    maker: f.maker ?? '',
    notes: f.notes ?? '',
    qtyText: qtyToText(f.qty),
    dateAdded: f.dateAdded,
    categoryNames: f.categories.map((c) => c.name),
  }
}

/**
 * What the form sends through `fabricSchema`. A precut has no fabric type (like the prototype);
 * the amount goes as text so the schema reads it with parseQty.
 */
export function draftToInput(d: FabricDraft) {
  const precut = d.kind === 'precut'
  return {
    kind: d.kind,
    precutType: precut ? (d.precutChoice === CUSTOM_PRECUT ? d.customType : d.precutChoice) : null,
    name: d.name,
    fabricType: precut ? null : d.fabricType,
    collection: d.collection,
    maker: d.maker,
    notes: d.notes,
    qty: d.qtyText,
    dateAdded: d.dateAdded,
    categoryNames: d.categoryNames,
  }
}

/** Precut ↔ yardage keeps everything she typed except the amount, which means something else now. */
export function switchKind(d: FabricDraft, kind: FabricKind): FabricDraft {
  if (d.kind === kind) return d
  return { ...d, kind, qtyText: '' }
}

const clamp = (n: number) => Math.min(MAX_QTY, Math.max(0, n))

/** The − / + buttons on a precut count: whole packs, never below 0. */
export function stepCount(text: string, delta: number): string {
  return String(clamp(Math.round(parseQty(text) ?? 0) + delta))
}

/** The +¼ +½ +¾ +1 buttons: adds to what she typed (nothing readable counts as 0). */
export function addYards(text: string, amount: number): string {
  return qtyToText(clamp(roundQty((parseQty(text) ?? 0) + amount)))
}

/** "That's 1 ½ yd." under the yardage field, or null while the text isn't an amount yet. */
export function yardsPreview(text: string): string | null {
  const n = parseQty(text)
  return n === null ? null : `That's ${formatQtyUnit(n, 'yards')}.`
}
