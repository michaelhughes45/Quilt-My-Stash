import type { Fabric } from '../types/fabrics.js'
import { formatQtyUnit, qtyEquals } from './fractions.js'

type FabricWords = Pick<Fabric, 'kind' | 'precutType' | 'name' | 'fabricType' | 'collection' | 'maker'>

/** The big line on a card: a precut's collection (or name, or type); yardage's name. Prototype `fabTitle`. */
export function fabricTitle(f: FabricWords): string {
  if (f.kind === 'precut') return f.collection || f.name || f.precutType || 'Precut'
  return f.name || 'Yardage'
}

/** The small line: "Charm Pack", or "Yardage · Flannel". Prototype `fabKicker`. */
export function fabricKicker(f: FabricWords): string {
  if (f.kind === 'precut') return f.precutType || 'Precut'
  return f.fabricType ? `Yardage · ${f.fabricType}` : 'Yardage'
}

/** "Collection · maker" under the title. A precut's collection is already its title, so only the maker shows. */
export function fabricMeta(f: FabricWords): string {
  return [f.kind === 'yardage' ? f.collection : null, f.maker].filter(Boolean).join(' · ')
}

/** An amount of this fabric in her words: "1 ½ yd", "12 fat quarters", "2 packs". Prototype `fabQty`. */
export function fabricQty(f: Pick<Fabric, 'kind' | 'precutType'>, n: number): string {
  if (f.kind === 'yardage') return formatQtyUnit(n, 'yards')
  const type = f.precutType?.trim() ?? ''
  return formatQtyUnit(n, 'precuts', /^fat\b/i.test(type) ? type.toLowerCase() : undefined)
}

/** What is free, in words: "2 ½ yd", "None", or "Short by ½ yd". */
export function fabricFree(f: Pick<Fabric, 'kind' | 'precutType' | 'available'>): { label: 'Free' | 'Short by'; text: string } {
  if (qtyEquals(f.available, 0)) return { label: 'Free', text: 'None' }
  if (f.available < 0) return { label: 'Short by', text: fabricQty(f, -f.available) }
  return { label: 'Free', text: fabricQty(f, f.available) }
}

/** Short accessible name for a card: "Navy flannel, Yardage · Flannel. Have 3 yd, 2 ½ yd free." */
export function fabricSummary(f: FabricWords & Pick<Fabric, 'qty' | 'available'>): string {
  const free = fabricFree(f)
  const rest =
    free.label === 'Short by' ? `short by ${free.text}` : free.text === 'None' ? 'none free' : `${free.text} free`
  return `${fabricTitle(f)}, ${fabricKicker(f)}. Have ${fabricQty(f, f.qty)}, ${rest}.`
}

/** A fabric's full name in a sentence: "Charm Pack – Laguna Sunrise", "Navy flannel". Prototype `fabLabel`. */
export function fabricLabel(f: FabricWords, separator = ' – '): string {
  const title = fabricTitle(f)
  if (f.kind === 'yardage') return title
  const type = f.precutType?.trim() || 'Precut'
  return title === type ? type : `${type}${separator}${title}`
}

/** The name saved on a finished project's fabric, kept after the fabric is gone: "Charm Pack · Laguna Sunrise". */
export function fabricSnapshot(f: FabricWords): string {
  return fabricLabel(f, ' · ')
}
