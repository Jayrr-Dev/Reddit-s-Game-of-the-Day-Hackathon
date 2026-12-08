import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type { PlayerHitPop } from '../../../hooks/useHitPops';
import {
  POV_LIGHTNING_MS, POV_LIGHTNING_PRIORITY, POV_LIGHTNING_REDUCED_MS,
  povLightningIntensity, povLightningKind, povLightningTracks, type PovLightningKind,
} from '../../../content/povLightning';
import { prefersReducedMotion } from '../../../lib/motion';
import './pov-lightning.css';

type Pulse = { id: number; kind: PovLightningKind; hpLossFraction: number; isRioContact: boolean; time: number };

function PulseArt({ pulse }: { pulse: Pulse }) {
  const { depth, peak, width, haze } = povLightningIntensity(pulse.hpLossFraction);
  const tracks = useMemo(() => povLightningTracks(pulse.id, depth), [pulse.id, depth]);
  return <div data-pov-lightning-edge={pulse.kind} data-rio-lightning-contact={pulse.isRioContact || undefined}
    className="pov-lightning-edge" data-hp-loss-fraction={pulse.hpLossFraction} aria-hidden="true"
    style={{ '--edge-peak': peak, '--edge-width': width + 'px', '--edge-haze': haze, '--edge-white-core': (depth * 88) + '%', '--edge-static': Math.min(.5, peak * .7) } as CSSProperties}>
    <svg viewBox="0 0 1000 650" preserveAspectRatio="none" focusable="false">
      {tracks.map(({ path, forks, delay }, index) => <g key={index} style={{ '--edge-arc-delay': delay + 'ms' } as CSSProperties}>
        <path d={path} pathLength={1} className="pov-lightning-aura" />
        <path d={path} pathLength={1} className="pov-lightning-core" />
        {forks.map(fork => <path key={fork} d={fork} pathLength={1} className="pov-lightning-fork" />)}
      </g>)}
    </svg>
  </div>;
}

/** Attach edge arcs to the existing player impact queue, never to ambient weather or a held status. */
export function PovLightningEdges({ hits, rioBoltImpact }: {
  hits: readonly PlayerHitPop[]; rioBoltImpact?: string | undefined;
}) {
  const latestPop = useRef(-1);
  const latestRioContact = useRef<string | undefined>(undefined);
  const sequence = useRef(0);
  const [pulse, setPulse] = useState<Pulse>();
  useLayoutEffect(() => {
    const isRioContact = !!rioBoltImpact && rioBoltImpact !== latestRioContact.current;
    if (rioBoltImpact) latestRioContact.current = rioBoltImpact;
    let kind: PovLightningKind | undefined = isRioContact ? 'contact' : undefined;
    let latest = latestPop.current;
    let hpLossFraction = 0;
    for (const hit of hits) {
      if (hit.id <= latestPop.current) continue;
      latest = Math.max(latest, hit.id);
      const impact = povLightningKind(hit);
      if (impact === 'hit' || impact === 'burst') hpLossFraction += hit.hpLossFraction ?? 0;
      if (impact && (!kind || POV_LIGHTNING_PRIORITY[impact] > POV_LIGHTNING_PRIORITY[kind])) kind = impact;
    }
    latestPop.current = latest;
    if (!kind) return;
    const time = performance.now();
    const incoming = { id: ++sequence.current, kind, hpLossFraction, isRioContact, time };
    setPulse(current => {
      // Damage and its debuff can commit in successive frames. Keep one edge strike.
      if (current && time - current.time < 85) {
        if (incoming.hpLossFraction === 0 && POV_LIGHTNING_PRIORITY[current.kind] >= POV_LIGHTNING_PRIORITY[incoming.kind]) return current;
        return { ...incoming, id: current.id,
          kind: POV_LIGHTNING_PRIORITY[incoming.kind] >= POV_LIGHTNING_PRIORITY[current.kind] ? incoming.kind : current.kind,
          hpLossFraction: current.hpLossFraction + incoming.hpLossFraction,
          isRioContact: current.isRioContact || incoming.isRioContact };
      }
      return incoming;
    });
  }, [hits, rioBoltImpact]);
  useEffect(() => {
    if (!pulse) return;
    const duration = prefersReducedMotion() ? POV_LIGHTNING_REDUCED_MS : POV_LIGHTNING_MS;
    const timer = window.setTimeout(() => setPulse(current => current?.id === pulse.id ? undefined : current), duration);
    return () => window.clearTimeout(timer);
  }, [pulse]);
  return pulse ? <PulseArt key={pulse.id} pulse={pulse} /> : null;
}
