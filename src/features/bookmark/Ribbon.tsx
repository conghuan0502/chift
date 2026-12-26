import { HEART_BOX, HEART_LEGS } from '@/features/explore/heart';

/** A bookmark of red ribbon with a heart stitched on it. It reaches up behind the header, so it can swing. */
export function Ribbon({ className }: { className?: string }) {
  return (
    <svg data-ribbon className={className} viewBox="0 0 48 136" fill="none" strokeLinecap="round" aria-hidden>
      <path d="M0 0h48v136l-24-17-24 17z" fill="var(--red)" />
      <path d="M5 0v124M43 0v124" stroke="var(--pink)" strokeWidth="1.4" strokeDasharray="5 5" />
      <svg x="10" y="56" width="28" height="24" viewBox={HEART_BOX} stroke="var(--white-thread)" strokeWidth="0.3">
        {HEART_LEGS.map((d) => (
          <path key={d} data-leg d={d} />
        ))}
      </svg>
    </svg>
  );
}
