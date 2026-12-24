export type Side = 'top' | 'bottom' | 'left' | 'right';

interface Size {
  width: number;
  height: number;
}

type Anchor = Pick<DOMRect, 'left' | 'top' | 'right' | 'bottom'>;

const GAP = 8;
/** Always left free along the edges of the window. */
const EDGE = 6;

const OPPOSITE: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };

const within = (value: number, room: number) => Math.max(EDGE, Math.min(value, room - EDGE));

/** Where a tooltip goes: on the side that was asked for, or across from it when only that has room. */
export function placeTip(anchor: Anchor, tip: Size, view: Size, side: Side) {
  const room: Record<Side, number> = {
    top: anchor.top - GAP - tip.height,
    bottom: view.height - anchor.bottom - GAP - tip.height,
    left: anchor.left - GAP - tip.width,
    right: view.width - anchor.right - GAP - tip.width,
  };
  const at = room[side] < EDGE && room[OPPOSITE[side]] >= EDGE ? OPPOSITE[side] : side;
  const isUpright = at === 'top' || at === 'bottom';
  const x = isUpright ? (anchor.left + anchor.right - tip.width) / 2 : at === 'left' ? room.left : anchor.right + GAP;
  const y = isUpright ? (at === 'top' ? room.top : anchor.bottom + GAP) : (anchor.top + anchor.bottom - tip.height) / 2;
  return {
    side: at,
    x: Math.round(within(x, view.width - tip.width)),
    y: Math.round(within(y, view.height - tip.height)),
  };
}
