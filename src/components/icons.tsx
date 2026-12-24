/* Drawn in the colour of the text around them. */

const icon = { width: 20, height: 20, viewBox: '0 0 20 20', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

export const UndoIcon = () => (
  <svg {...icon}>
    <path d="M7.5 4 3.5 8l4 4M4 8h7.5a4.5 4.5 0 0 1 0 9H8" />
  </svg>
);

export const RedoIcon = () => (
  <svg {...icon}>
    <path d="m12.5 4 4 4-4 4M16 8H8.5a4.5 4.5 0 0 0 0 9H12" />
  </svg>
);

export const DownloadIcon = () => (
  <svg {...icon}>
    <path d="M10 3v9.5M6 9l4 4 4-4M3.5 16.5h13" />
  </svg>
);

export const PlusIcon = () => (
  <svg {...icon}>
    <path d="M10 4v12M4 10h12" />
  </svg>
);

export const MinusIcon = () => (
  <svg {...icon}>
    <path d="M4 10h12" />
  </svg>
);

export const CropIcon = () => (
  <svg {...icon}>
    <path d="M5.5 2v12.5H18M2 5.5h12.5V18" />
  </svg>
);

/** Between the edges, in both directions. */
export const CentreIcon = () => (
  <svg {...icon}>
    <path d="M10 2v3M10 15v3M2 10h3M15 10h3M7 7h6v6H7z" />
  </svg>
);

export const CopyIcon = () => (
  <svg {...icon}>
    <path d="M7 7h10v10H7zM13 7V3H3v10h4" />
  </svg>
);

export const RemoveIcon = () => (
  <svg {...icon}>
    <path d="M3.5 5.5h13M8 5.5V3h4v2.5M5 5.5 5.8 17h8.4L15 5.5M8.4 9v4.5M11.6 9v4.5" />
  </svg>
);

/** Arrows from the edge towards the middle. */
export const PutBackIcon = () => (
  <svg {...icon}>
    <path d="M9 3H3v14h6M17.5 10H8M11.5 6.5 8 10l3.5 3.5" />
  </svg>
);

export const CloseIcon = () => (
  <svg {...icon}>
    <path d="m5 5 10 10M15 5 5 15" />
  </svg>
);

export const PlayIcon = () => (
  <svg {...icon}>
    <path d="M6.5 4v12l9-6z" fill="currentColor" />
  </svg>
);

export const PauseIcon = () => (
  <svg {...icon}>
    <path d="M7 4.5v11M13 4.5v11" strokeWidth="2.6" />
  </svg>
);

export const CheckIcon = () => (
  <svg {...icon} strokeWidth={2.2}>
    <path data-check d="m4.5 10.5 3.7 3.7 7.3-8" />
  </svg>
);

export const BackIcon = () => (
  <svg {...icon}>
    <path d="M12.5 4 6.5 10l6 6" />
  </svg>
);

export const ForwardIcon = () => (
  <svg {...icon}>
    <path d="m7.5 4 6 6-6 6" />
  </svg>
);

export const PrintIcon = () => (
  <svg {...icon}>
    <path d="M6 7V3h8v4M6 14H3.5V7h13v7H14M6 11.5h8V17H6z" />
  </svg>
);

export const PencilIcon = () => (
  <svg {...icon}>
    <path d="M3.5 16.5l.8-3.6L13.4 3.8l2.8 2.8-9.1 9.1zM11.4 5.8l2.8 2.8" />
  </svg>
);

export const RetryIcon = () => (
  <svg {...icon}>
    <path d="M16 4v4h-4M15.6 8A6 6 0 1 0 16 11.5" />
  </svg>
);

/** A quarter turn to the right. */
export const TurnIcon = () => (
  <svg {...icon}>
    <path d="m13.5 2.5 3 3-3 3M16 5.5H9a4.5 4.5 0 0 0-4.5 4.5M3 13h9v4H3z" />
  </svg>
);

/** Upright on a level line. */
export const StraightenIcon = () => (
  <svg {...icon}>
    <path d="M3 17h14M6.5 13.5h7V3h-7z" />
  </svg>
);

/** The page with its tools on the left. */
export const ToolsIcon = () => (
  <svg {...icon}>
    <path d="M3 4h14v12H3zM8 4v12" />
  </svg>
);

export const CardIcon = () => (
  <svg {...icon}>
    <path d="M2.5 5h15v11h-15zM5.5 8.5h5M5.5 11.5h3" />
  </svg>
);

export const PhotoIcon = () => (
  <svg {...icon}>
    <path d="M3 3.5h14v13H3zM3.5 14l4-4.5 3.2 3.4 2-2 3.8 3.6M12.8 7.2h.01" />
  </svg>
);

/** Three cross stitches. */
export const StitchIcon = () => (
  <svg {...icon}>
    <path d="M3.5 3.5l5 5M8.5 3.5l-5 5M11.5 3.5l5 5M16.5 3.5l-5 5M7.5 11.5l5 5M12.5 11.5l-5 5" />
  </svg>
);

export const RowBackIcon = () => (
  <svg {...icon}>
    <path d="M5 4.5v11M15.5 4.5v11L8.5 10z" />
  </svg>
);

export const RowNextIcon = () => (
  <svg {...icon}>
    <path d="M15 4.5v11M4.5 4.5v11l7-5.5z" />
  </svg>
);

export const AllDoneIcon = () => (
  <svg {...icon}>
    <path d="m2.5 10.8 3.4 3.4 6.6-7.6M10.4 13.4l.9.8 6.4-7.6" />
  </svg>
);

export const CloseUpIcon = () => (
  <svg {...icon}>
    <path d="M8.7 3.2a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM12.7 12.7l4 4M8.7 6.5v4.4M6.5 8.7h4.4" />
  </svg>
);

export const WholeIcon = () => (
  <svg {...icon}>
    <path d="M3 7V3.5h4M13 3.5h4V7M17 13v3.5h-4M7 16.5H3V13M6.5 7.5h7v5h-7z" />
  </svg>
);

/** A needle with its thread. */
export const NeedleIcon = () => (
  <svg {...icon}>
    <path d="M4 16 14.6 5.4M13 4.4a2 2 0 0 1 2.8 2.8L4 16M15.8 4.6c2-2.2 2.4 3-.3 5.4s-1.5 5 1 5.5" />
  </svg>
);

/** Half dark, half light. */
export const MonoIcon = () => (
  <svg {...icon}>
    <circle cx="10" cy="10" r="6.8" />
    <path d="M10 3.2a6.8 6.8 0 0 1 0 13.6z" fill="currentColor" />
  </svg>
);

/** The three colours of a print, overlapping. */
export const ColorIcon = () => (
  <svg {...icon}>
    <circle cx="10" cy="7" r="4" />
    <circle cx="7" cy="12.3" r="4" />
    <circle cx="13" cy="12.3" r="4" />
  </svg>
);

/** A frame in the proportions it stands for. With a picture in it, it stands for all of a photo. */
export function FrameIcon({ ratio, picture }: { ratio: number; picture?: boolean }) {
  const width = 24 * Math.min(1, ratio);
  const height = 24 / Math.max(1, ratio);
  const [left, bottom] = [14 - width / 2, 14 + height / 2];
  return (
    <svg {...icon} width={28} height={28} viewBox="0 0 28 28">
      <rect x={left} y={14 - height / 2} width={width} height={height} rx="1" />
      {picture && <path d={`M${left} ${bottom - height * 0.2}l${width * 0.35} ${-height * 0.35} ${width * 0.3} ${height * 0.25} ${width * 0.12} ${-height * 0.12} ${width * 0.23} ${height * 0.22}`} />}
    </svg>
  );
}
