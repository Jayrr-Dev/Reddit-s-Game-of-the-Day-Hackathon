// --- BOSS CITY PLAN ---
// The tall, scrolling map of a v121 City Boss or Region Boss city (Sam, 2026-12-07):
// open grass below the city wall, the City Gate in the wall, streets above it.
// LocalAreaMap keeps the pins and rules; this file draws the ground and the wall
// and holds the scrolling board. The passages come from shared/game/bossCity.ts.
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { BOSS_CITY_ROWS } from '../../../shared/constants/bossCity';
import './bossCityPlan.css';

// --- GROUND ---
/** Grass outside the walls and the crenellated city wall with the gate gap at the centre. */
export function BossCityGround({ yUnit, wall = BOSS_CITY_ROWS.wall }: { yUnit: number; wall?: number }) {
  const wallY = wall * yUnit;
  const bottom = 100 * yUnit;
  const gateHalfWidth = 52;
  // Merlons every 40 units along the wall, skipping the gate opening.
  const merlons = Array.from({ length: 20 }, (_, index) => index * 40 + 8).filter(x => Math.abs(x + 12 - 400) > gateHalfWidth + 12);
  return <g pointerEvents="none" data-boss-city-ground>
    <path className="boss-city-grass" d={`M0 ${wallY}H800V${bottom}H0Z`} />
    {Array.from({ length: 14 }, (_, index) => {
      const x = 30 + index * 57;
      const y = wallY + 40 + ((index * 53) % 5) * ((bottom - wallY - 70) / 5);
      return <path key={index} className="boss-city-tuft" d={`M${x} ${y}l4 -9m3 9 1 -11m4 11 5 -8`} />;
    })}
    <path className="boss-city-wall" d={`M0 ${wallY - 14}H${400 - gateHalfWidth}V${wallY + 10}H0Z M${400 + gateHalfWidth} ${wallY - 14}H800V${wallY + 10}H${400 + gateHalfWidth}Z`} />
    {merlons.map(x => <path key={x} className="boss-city-wall" d={`M${x} ${wallY - 14}v-10h24v10`} />)}
    <path className="boss-city-wall-joint" d={`M0 ${wallY - 2}H${400 - gateHalfWidth}M${400 + gateHalfWidth} ${wallY - 2}H800`} />
    <path className="boss-city-gate-tower" d={`M${400 - gateHalfWidth - 18} ${wallY - 32}h22v46h-22Z M${400 + gateHalfWidth - 4} ${wallY - 32}h22v46h-22Z`} />
  </g>;
}

// --- SCROLLING BOARD ---
/**
 * A board several screens tall inside the map chart, which scrolls vertically.
 * Pins keep their percent positions, now percent of the tall board. On a
 * one-screen map it renders its children unchanged.
 */
export function TallBoard({ screens, focusY, children }: { screens: number; focusY: number; children: ReactNode }) {
  const board = useRef<HTMLDivElement>(null);
  // Bring the player's current stop (or the entrance) into view whenever it changes.
  useLayoutEffect(() => {
    const element = board.current;
    const chart = element?.parentElement;
    if (!element || !chart) return;
    chart.scrollTop = Math.max(0, element.offsetHeight * focusY / 100 - chart.clientHeight / 2);
  }, [focusY]);
  if (screens <= 1) return <>{children}</>;
  return <div ref={board} className="local-area-tall-board" style={{ height: screens * 100 + '%' }}>{children}</div>;
}
