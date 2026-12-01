import { fabricQty } from '../../lib/fabricText'
import { isPositive } from '../../lib/fractions'
import type { Fabric } from '../../types/fabrics'
import { ProjectsIcon } from '../icons'

/** Edit only: the unfinished projects this fabric is set aside for (prototype "Used in projects"). */
export function FabricUsedIn({ fabric }: { fabric: Fabric }) {
  const short = fabric.spokenFor - fabric.qty
  return (
    <div className="field">
      <span className="lbl">Used in projects</span>
      {fabric.projectNames.length ? (
        <>
          <ul className="chips">
            {fabric.projectNames.map((name) => (
              <li key={name} className="chip proj">
                <ProjectsIcon />
                {name}
              </li>
            ))}
          </ul>
          <span className="hint">
            {fabricQty(fabric, fabric.spokenFor)} spoken for
            {isPositive(short) ? `, so you're short by ${fabricQty(fabric, short)}` : ''}.
          </span>
        </>
      ) : (
        <span className="muted">Not set aside for any project yet.</span>
      )}
    </div>
  )
}
