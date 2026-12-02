-- A project moved back to in progress can get more of a fabric it already used: setting aside the
-- same fabric for the same item adds onto the deducted row (qty > qty_deducted). Only the part not
-- yet taken out of the stash is spoken for, so a row counts for qty − qty_deducted while that is
-- more than 0 (stash-math-reviewer finding on Finish project, spec 17).
create or replace view fabric_summary as
  select f.*,
         coalesce(sum(a.qty - coalesce(a.qty_deducted, 0))
                    filter (where p.status <> 'finished' and a.qty > coalesce(a.qty_deducted, 0)), 0) as spoken_for,
         coalesce(array_agg(distinct p.name)
                    filter (where p.status <> 'finished' and a.qty > coalesce(a.qty_deducted, 0)), '{}') as project_names
  from fabrics f
  left join allocations a on a.fabric_id = f.id
  left join project_components c on c.id = a.component_id
  left join projects p on p.id = c.project_id
  group by f.id;
