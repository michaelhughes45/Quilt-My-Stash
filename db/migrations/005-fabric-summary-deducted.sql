-- Fabric that Finish already took out of the stash (qty_deducted set) is never spoken for again,
-- even if the project is moved back to in progress ("Re-opening does not restore fabric").
-- Note: `f.*` is expanded when the view is created, so a column added to fabrics later needs a
-- migration that recreates this view.
create or replace view fabric_summary as
  select f.*,
         coalesce(sum(a.qty) filter (where p.status <> 'finished' and a.qty_deducted is null), 0) as spoken_for,
         coalesce(array_agg(distinct p.name) filter (where p.status <> 'finished' and a.qty_deducted is null), '{}') as project_names
  from fabrics f
  left join allocations a on a.fabric_id = f.id
  left join project_components c on c.id = a.component_id
  left join projects p on p.id = c.project_id
  group by f.id;
