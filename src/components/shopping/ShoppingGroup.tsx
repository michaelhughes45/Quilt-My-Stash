import { Link } from 'react-router'
import { swatchCss, type Swatch } from '../../lib/swatches'
import type { ShoppingGroup as Group } from '../../lib/shopping'
import { StatusPill } from '../projects/StatusPill'
import { ShoppingRow } from './ShoppingRow'
import styles from './Shopping.module.css'

interface ShoppingGroupProps {
  group: Group
  ticks: readonly string[]
  onTick: (componentId: string, ticked: boolean) => void
}

/** "Goes with" and the swatches of fabric already set aside, to hold a bolt up to in the shop. */
function GoesWith({ swatches }: { swatches: Swatch[] }) {
  if (!swatches.length) return null
  return (
    <p className={styles.goesWith}>
      Goes with
      {swatches.map((s, i) => (
        <span key={i} className={styles.swatch} style={swatchCss(s)} aria-hidden="true" />
      ))}
      <span className="visually-hidden">
        {swatches.length === 1 ? 'the fabric' : `the ${swatches.length} fabrics`} already set aside
      </span>
    </p>
  )
}

/** One project's things to pick up (prototype `.shopgroup`), its name linking to the project. */
export function ShoppingGroup({ group, ticks, onTick }: ShoppingGroupProps) {
  const { project, goesWith, items } = group
  const headingId = `shop-group-${project.id}`
  return (
    <section className={styles.group} aria-labelledby={headingId}>
      <div className={styles.head}>
        <h2 id={headingId} className={styles.name}>
          <Link to={`/projects/${project.id}`}>{project.name}</Link>
        </h2>
        <StatusPill status={project.status} />
        <GoesWith swatches={goesWith} />
      </div>
      <ul className={styles.list}>
        {items.map((item) => (
          <ShoppingRow
            key={item.componentId}
            item={item}
            projectId={project.id}
            projectName={project.name}
            ticked={ticks.includes(item.componentId)}
            onTick={(ticked) => onTick(item.componentId, ticked)}
          />
        ))}
      </ul>
    </section>
  )
}
