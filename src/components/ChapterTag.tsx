/**
 * ChapterTag + OrbitDivider — the space-chapter identity shared by
 * every section: each section is an orbit stop on one journey
 * (Launch → Mission → Systems → Orbit → Journey → Transmission).
 * Pure CSS motifs: a small ringed planet, a hairline orbit path.
 */

/** Small ringed-planet mark (CSS only). */
export function PlanetMark({ className = '' }: { className?: string }) {
  return (
    <span className={`planet-mark ${className}`} aria-hidden="true">
      <span className="planet-mark-body" />
      <span className="planet-mark-ring" />
    </span>
  );
}

export default function ChapterTag({
  index,
  name,
}: {
  index: string;
  name: string;
}) {
  return (
    <p className="reveal chapter-tag">
      <PlanetMark />
      <span className="chapter-tag-index">{index}</span>
      <span className="chapter-tag-line" aria-hidden="true" />
      <span>{name}</span>
    </p>
  );
}

/** Hairline orbit path with a planet node, between sections. */
export function OrbitDivider() {
  return (
    <div className="orbit-divider" aria-hidden="true">
      <span className="orbit-divider-path" />
      <PlanetMark className="orbit-divider-planet" />
      <span className="orbit-divider-moon" />
    </div>
  );
}
