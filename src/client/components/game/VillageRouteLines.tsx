import type { AreaMapNode } from '../../../shared/game/areaMap';
import { villageRouteLayout } from '../../../shared/game/villageRouteMap';
export function VillageRouteLines({ edges, nodes, selected, interaction }: {
  edges: ReturnType<typeof villageRouteLayout>['edges']; nodes: readonly AreaMapNode[]; selected?: AreaMapNode | undefined; interaction: boolean;
}) {
  return <>
    <svg className="local-area-ink village-route-ink" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {edges.map(edge => {
        const closed = nodes.some(node => node.closed && ((node.kind === 'building' && node.room === edge.building)
          || (edge.room !== undefined && node.room === edge.room && node.fork === edge.fork)));
        const traveled = nodes.some(node => node.kind === 'building' && node.room === edge.building && node.visited);
        const picked = selected?.id === edge.id || (edge.fork !== undefined && edge.fork === selected?.fork && edge.room === selected?.room);
        return <path key={edge.id} data-closed={closed || undefined} data-active={(picked || traveled || (interaction && edge.id === 'to-market')) && !closed || undefined}
          d={`M${edge.from.x} ${edge.from.y}L${edge.to.x} ${edge.to.y}`} vectorEffect="non-scaling-stroke" />;
      })}
    </svg>
  </>;
}
