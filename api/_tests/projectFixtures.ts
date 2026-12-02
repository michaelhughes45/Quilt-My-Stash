import type { Row } from '../_lib/db.js'
import { fake } from './helpers.js'

export const P1 = '6f1c2a5e-8a4b-4d7e-9b1a-2c3d4e5f6a7b'
export const K1 = '11111111-1111-4111-8111-111111111111'
export const K2 = '22222222-2222-4222-8222-222222222222'
export const A1 = '33333333-3333-4333-8333-333333333333'
export const F1 = '44444444-4444-4444-8444-444444444444'
export const F7 = '55555555-5555-4555-8555-555555555555'

/** SQL the project queries send, for `fake.on` / `fake.callsTo`. */
export const SQL = {
  selectProject: /from projects p\s+where p\.user_id = \$1/,
  fabricsById: /from fabric_summary f/,
  countProjects: /count\(\*\)::int as n from projects/,
  insertProject: /insert into projects/,
  insertComponents: /insert into project_components/,
  lockProjectForEdit: /select status, date_started::text/,
  lockProject: /select type, status from projects/,
  updateProject: /update projects\s+set name/,
  deleteProject: /delete from projects/,
  ownProject: /^select id from projects where id = \$1 and user_id = \$2$/,
  images: /from project_images\s+where project_id = \$1/,
  touch: /update projects set updated_at = now\(\) where id = \$1$/,
  lockComponent: /from project_components c\s+join projects p/,
  countItems: /from project_components where project_id/,
  updateComponent: /update project_components/,
  deleteComponent: /delete from project_components/,
  findFabric: /select kind from fabrics/,
  insertAllocation: /insert into allocations/,
  lockAllocation: /from allocations a\s+join project_components/,
  updateAllocation: /update allocations/,
  deleteAllocation: /delete from allocations where id/,
}

/** Sunrise Lap Quilt as the project query returns it: precut covered, backing short, binding with no amount. */
export const projectRow = (over: Row = {}): Row => ({
  id: P1,
  name: 'Sunrise Lap Quilt',
  type: 'quilt',
  status: 'in_progress',
  finished_size: '60" x 72"',
  block_size: '12"',
  date_started: '2026-09-14',
  date_finished: null,
  created_at: new Date('2026-09-14T12:00:00Z'),
  updated_at: new Date('2026-11-12T12:00:00Z'),
  components: [
    {
      id: K1, component: 'precut_yardage', label: null, required: true, unit: 'precuts', qty_needed: 2, sort_order: 0,
      allocations: [{ id: A1, fabric_id: F1, qty: 2, qty_deducted: null, fabric_snapshot: null }],
    },
    { id: K2, component: 'backing', label: null, required: true, unit: 'yards', qty_needed: 4, sort_order: 1, allocations: [] },
  ],
  ...over,
})

export const fabricRow = (over: Row = {}): Row => ({
  id: F1,
  kind: 'precut',
  precut_type: 'Charm Pack',
  name: null,
  fabric_type: null,
  qty: '2.000',
  collection: 'Laguna Sunrise',
  maker: 'Moda',
  notes: null,
  date_added: '2026-04-12',
  updated_at: new Date('2026-11-30T15:00:00Z'),
  categories: [],
  spoken_for: '2.000',
  project_names: ['Sunrise Lap Quilt'],
  ...over,
})

/** Answers every project query with a happy path; tests override what they need. */
export function happyDb() {
  fake.reset()
  fake.on(SQL.selectProject, [projectRow()])
  fake.on(SQL.fabricsById, [fabricRow()])
  fake.on(SQL.countProjects, [{ n: 5 }])
  fake.on(SQL.insertProject, [{ id: P1 }])
  fake.on(SQL.insertComponents, [])
  fake.on(SQL.lockProjectForEdit, [{ status: 'planned', date_started: null, date_finished: null }])
  fake.on(SQL.lockProject, [{ type: 'quilt', status: 'in_progress' }])
  fake.on(SQL.updateProject, [])
  fake.on(SQL.deleteProject, [{ id: P1 }])
  fake.on(SQL.ownProject, [{ id: P1 }])
  fake.on(SQL.images, [])
  fake.on(SQL.touch, [])
  fake.on(SQL.lockComponent, [{ project_id: P1, status: 'in_progress', component: 'backing' }])
  fake.on(SQL.countItems, [{ n: 2, has_it: false, next_sort: 2 }])
  fake.on(SQL.updateComponent, [])
  fake.on(SQL.deleteComponent, [])
  fake.on(SQL.findFabric, [{ kind: 'yardage' }])
  fake.on(SQL.insertAllocation, [{ id: A1 }])
  fake.on(SQL.lockAllocation, [{ project_id: P1, status: 'in_progress', kind: 'yardage' }])
  fake.on(SQL.updateAllocation, [])
  fake.on(SQL.deleteAllocation, [])
}
