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
