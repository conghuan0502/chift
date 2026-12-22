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
