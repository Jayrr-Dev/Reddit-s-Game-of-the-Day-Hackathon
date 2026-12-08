import './pov-blade-cut.css';

type BladeVariant = 'crimson-sweep' | 'white-arc' | 'stacked';

/** Blade trails share the original slash's 100 x 12 footprint. */
export function PovBladeCut({ thickness, reverse, variant }: {
  thickness: number;
  reverse: boolean;
  variant: BladeVariant;
}) {
  const belly = 6 + thickness;
  return (
    <svg className="pov-blade-cut" data-pov-blade-cut={variant} data-reverse={reverse || undefined}
      viewBox="0 0 100 12" aria-hidden="true">
      {variant === 'stacked' ? <>
        <g className="pov-blade-trail pov-stack-lead">
          <path d="M0 9.7C24 5.8 65 .9 100 .5C66 2.1 27 7.2 0 9.7Z" />
          <path className="pov-stack-trace" d="M3 10C31 6.3 64 3.2 89 2.3C61 4.4 27 8.5 3 10Z" />
        </g>
        <g className="pov-blade-trail pov-stack-middle">
          <path d="M5 10.5C24 7.6 57 4.4 96 3.1C61 5.7 26 9.2 5 10.5Z" />
          <path className="pov-stack-trace" d="M20 10.8C45 8.1 66 7 87 6.2C62 8.4 42 9.5 20 10.8Z" />
        </g>
        <g className="pov-blade-trail pov-stack-last">
          <path d="M12 11.8C40 9.7 70 7 99 5.4C73 8.5 40 10.8 12 11.8Z" />
        </g>
      </> : variant === 'white-arc' ? <>
        <g className="pov-blade-trail">
          <path className="pov-white-arc"
            d="M0 10.8C19 7.2 36 2.1 62 1.8C78 1.7 91 4.2 100 8.7C87 3.8 73 3.1 61 3.2C37 3.2 19 8 0 10.8Z" />
        </g>
        <g className="pov-blade-flecks pov-white-flecks">
          <path d="m20 6.8 2.9-3.8-.9 2.8Zm13-2.9 2.9-3.5-1 2.7Zm12-2 2.2-1.7-.8 1.5Zm18 3.5 1.8 3.8-2.8-3.6Zm13 .7 3.3 3.4-4.2-3.1Zm11 1.3 3.8 2.2-4.7-1.6Z" />
        </g>
      </> : <>
        <g className="pov-blade-trail">
          <path className="pov-blade-smear"
            d={`M0 7 C25 ${belly + 1} 61 ${belly + 1} 100 2 C74 8 51 10 28 10 L38 8.7 C23 9 12 8 0 7Z`} />
          <path className="pov-blade-body"
            d={`M0 7 C27 ${belly} 63 ${belly - 1} 100 2 C67 .9 30 2.2 0 7Z`} />
          <path className="pov-blade-edge"
            d="M0 7 C31 2.4 68 .7 100 2 C67 2.2 39 3.2 0 7Z" />
        </g>
        <g className="pov-blade-flecks">
          <path d="M26 4.5l4-1.6-2.1 1.5Z M48 2.2l4.2-1.5-2.2 1.3Z M69 1.4l3.5-1.4-1.7 1.2Z M80 5l5-1.3-3 1.4Z M57 9.5l4-1.4-1.6 1.1Z M32 11.6l3.6-1.4-1.4 1.4Z" />
        </g>
      </>}
    </svg>
  );
}
