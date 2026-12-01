/** Shared earth trail: slate verge, pale dirt and ink footsteps. */
export function MapTrail({ path, active, closed, id }: {
  path: string; active?: boolean | undefined; closed?: boolean | undefined; id?: string;
}) {
  return <g data-edge={id} data-closed={closed || undefined} data-active={active && !closed || undefined}>
    <path className="village-side-path-edge" d={path} />
    <path className="village-side-path" d={path} />
    <path className="village-trail-guide" d={path} vectorEffect="non-scaling-stroke" />
  </g>;
}
