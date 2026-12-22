/** A needle in stitch units, with its point at 0,0. */
export function Needle() {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path d="M0 0 L0.16 -0.8 L0.2 -5.2 Q0 -5.7 -0.2 -5.2 L-0.16 -0.8 Z" fill="#c9ccd1" stroke="#6d7178" strokeWidth="0.05" />
      <path d="M-0.05 -1 L-0.07 -4.2" stroke="#fff" strokeWidth="0.06" fill="none" />
      <path d="M0 -5.2 L0 -4.5" stroke="#3b3e44" strokeWidth="0.11" />
    </g>
  );
}
