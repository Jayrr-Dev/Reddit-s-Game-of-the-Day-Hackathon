/** The game's rarity triangle. Callers choose its size and placement. */
export function RarityGem({ gemClass, className }: { gemClass: string; className: string }) {
  return (
    <span aria-hidden data-card-rarity-gem
      className={`pointer-events-none rotate-180 bg-black [clip-path:polygon(0_0,100%_0,50%_100%)] ${className}`}>
      <span className={`absolute inset-0 ${gemClass} [clip-path:polygon(17%_14%,83%_14%,50%_80%)]`}>
        <span className="absolute inset-0 bg-[linear-gradient(rgb(255_255_255/0.55),transparent_60%)]" />
      </span>
    </span>
  );
}
