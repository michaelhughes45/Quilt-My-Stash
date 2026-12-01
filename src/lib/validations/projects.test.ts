import { describe, expect, it } from 'vitest'
import { allocationCreateSchema, componentInputSchema, componentUpdateSchema, projectCreateSchema, projectUpdateSchema } from './projects'

const item = (component: string, extra: Record<string, unknown> = {}) => ({ component, unit: 'yards', ...extra })
const quilt = {
  name: '  Sunrise Lap Quilt ',
  type: 'quilt',
  finishedSize: '60" x 72"',
  blockSize: '12"',
  components: [item('precut_yardage', { unit: 'precuts', qtyNeeded: '2' }), item('backing', { qtyNeeded: '4' }), item('batting')],
}

const fieldErrors = (result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) =>
  (result.error?.issues ?? []).map((i) => `${i.path.join('.')}: ${i.message}`)

describe('projectCreateSchema', () => {
  it('reads a quilt: trims, amounts read as fractions, blank amount → null', () => {
    const v = projectCreateSchema.parse({ ...quilt, components: [...quilt.components, item('binding', { qtyNeeded: '1/2' })] })
    expect(v.name).toBe('Sunrise Lap Quilt')
    expect(v.components.map((c) => c.qtyNeeded)).toEqual([2, 4, null, 0.5])
  })

  it('needs a name and a finished size', () => {
    const r = projectCreateSchema.safeParse({ ...quilt, name: ' ', finishedSize: '' })
    expect(fieldErrors(r)).toEqual(['name: Give the project a name.', 'finishedSize: Enter the finished size, like 60" x 72".'])
  })

  it('refuses an unknown type or item', () => {
    expect(projectCreateSchema.safeParse({ ...quilt, type: 'blanket' }).success).toBe(false)
    expect(projectCreateSchema.safeParse({ ...quilt, components: [...quilt.components, item('lining')] }).success).toBe(false)
  })

  it('checks the template: required items present, none it doesn’t have', () => {
    const r = projectCreateSchema.safeParse({ ...quilt, components: [item('precut_yardage'), item('batting'), item('zipper', { unit: 'each' })] })
    expect(fieldErrors(r)).toEqual(['components: A quilt doesn’t have zipper.', 'components: A quilt needs backing.'])
  })

  it('a bag can have several "other" items, each with its own name', () => {
    const v = projectCreateSchema.parse({
      name: 'Tote',
      type: 'bag',
      finishedSize: '15" x 16"',
      components: [item('precut_yardage'), item('backing'), item('batting'), item('other', { label: 'Handles' }), item('other', { label: ' Lining ' })],
    })
    expect(v.components.filter((c) => c.component === 'other').map((c) => c.label)).toEqual(['Handles', 'Lining'])
  })

  it('drops the block size for a bag', () => {
    const v = projectCreateSchema.parse({ name: 'Tote', type: 'bag', finishedSize: '15"', blockSize: '6"', components: [item('precut_yardage'), item('backing'), item('batting')] })
    expect(v.blockSize).toBeNull()
  })

  it('at most 50 items', () => {
    const many = Array.from({ length: 51 }, () => item('other', { unit: 'each' }))
    expect(projectCreateSchema.safeParse({ ...quilt, type: 'other', components: many }).success).toBe(false)
    expect(projectCreateSchema.safeParse({ ...quilt, type: 'other', components: many.slice(1) }).success).toBe(true)
  })

  it('drops unknown keys such as user_id and status', () => {
    const v = projectCreateSchema.parse({ ...quilt, user_id: 'someone-else', status: 'finished' })
    expect(v).not.toHaveProperty('user_id')
    expect(v).not.toHaveProperty('status')
  })
})

describe('componentInputSchema / componentUpdateSchema', () => {
  it('a label only counts for "other"', () => {
    expect(componentInputSchema.parse(item('backing', { label: 'x' })).label).toBeNull()
    expect(componentInputSchema.parse(item('other', { label: 'Handles' })).label).toBe('Handles')
  })

  it.each([['lots'], ['-1'], [10000], [{}]])('refuses the amount %j', (qtyNeeded) => {
    expect(componentUpdateSchema.safeParse({ unit: 'yards', qtyNeeded }).success).toBe(false)
  })

  it('accepts a blank amount, 0, and a unit change', () => {
    expect(componentUpdateSchema.parse({ unit: 'each', qtyNeeded: '' })).toEqual({ label: null, unit: 'each', qtyNeeded: null })
    expect(componentUpdateSchema.parse({ unit: 'yards', qtyNeeded: 0 }).qtyNeeded).toBe(0)
    expect(componentUpdateSchema.safeParse({ unit: 'metres' }).success).toBe(false)
  })
})

describe('projectUpdateSchema', () => {
  const info = { name: 'Sunrise', type: 'quilt', finishedSize: '60"', status: 'in_progress', today: '2026-12-01' }

  it('needs today, as a real date', () => {
    expect(projectUpdateSchema.safeParse({ ...info, today: undefined }).success).toBe(false)
    expect(projectUpdateSchema.safeParse({ ...info, today: '2026-02-30' }).success).toBe(false)
  })

  it('blank dates → null; real dates kept', () => {
    const v = projectUpdateSchema.parse({ ...info, dateStarted: '', dateFinished: '2026-11-30' })
    expect(v.dateStarted).toBeNull()
    expect(v.dateFinished).toBe('2026-11-30')
    expect(projectUpdateSchema.safeParse({ ...info, dateStarted: 'yesterday' }).success).toBe(false)
  })

  it('refuses an unknown status', () => {
    expect(projectUpdateSchema.safeParse({ ...info, status: 'done' }).success).toBe(false)
  })
})

describe('allocationCreateSchema', () => {
  it.each([['1 1/2', 1.5], [0.75, 0.75], ['⅛', 0.125]])('reads %j', (qty, n) => {
    expect(allocationCreateSchema.parse({ qty }).qty).toBe(n)
  })

  it.each([[0], ['0'], [-1], ['some'], [10000]])('refuses %j', (qty) => {
    expect(allocationCreateSchema.safeParse({ qty }).success).toBe(false)
  })
})
