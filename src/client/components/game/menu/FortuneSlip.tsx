import { FantasyOrnament } from '../../ui/FantasyOrnament';

/** One framed line. Only genuine prizes get the gold reveal. */
export function FortuneSlip({ text, tone = 'quiet', ornate = false }: { text: string; tone?: 'quiet' | 'win' | 'loss'; ornate?: boolean }) {
  return <div className="fortune-slip" data-tone={tone} data-ornate={ornate || undefined} role="status">
    {ornate && <FantasyOrnament/>}
    {tone === 'win' && <span className="fortune-sparks" aria-hidden="true">{['✦','·','✧','·','✦'].map((mark, i) =>
      <i key={i}>{mark}</i>)}</span>}
    <p>{text}</p>
  </div>;
}
