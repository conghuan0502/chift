import { gsap } from '@/lib/gsap';

const SVG = 'http://www.w3.org/2000/svg';

/** Half a square of the paper, so every cross lines up with the printed grid. */
const CELL = 14;

/** Tints of the envelopes, light enough to stay behind the words. */
const TINTS = ['#f4bccb', '#b9d6eb', '#f3d86f', '#bdd198', '#efa79f', '#e3c49d'];

const PATCHES = [
  ['.x.x.', 'xxxxx', '.xxx.', '..x..'],
  ['..x..', '.x.x.', 'x...x', '.x.x.', '..x..'],
  ['x...x...x', '.x.x.x.x.', '..x...x..'],
  ['.x.', 'xxx', '.x.'],
  ['xx.xx', 'xx.xx', '..x..', 'xx.xx', 'xx.xx'],
  ['x.x.x.x'],
];

/** What a patch has to stay clear of. */
const OBSTACLES = '[data-letter], [data-resewn], [data-face], [data-intro] > *';

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const touches = (a: Box, b: Box) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

/** Somewhere on the grid with nothing in front of it, or undefined when it is too crowded. */
function findRoom(hero: HTMLElement, rows: string[], taken: Iterable<Box>) {
  const { left, top, width, height } = hero.getBoundingClientRect();
  const boxes: Box[] = [...taken];
  hero.querySelectorAll(OBSTACLES).forEach((element) => {
    const box = element.getBoundingClientRect();
    if (box.width) boxes.push({ left: box.left - left, top: box.top - top, right: box.right - left, bottom: box.bottom - top });
  });
  const size = { width: rows[0].length * CELL, height: rows.length * CELL };
  const { random } = gsap.utils;
  for (let attempt = 0; attempt < 40; attempt++) {
    const x = random(CELL, width - size.width - CELL, CELL);
    const y = random(CELL, height - size.height - CELL, CELL);
    const box = { left: x - CELL, top: y - CELL, right: x + size.width + CELL, bottom: y + size.height + CELL };
    if (!boxes.some((other) => touches(box, other))) return { x, y, box };
  }
}

/** Small patches of cross stitch are sewn onto the paper, stay a while and are unpicked again. */
export function sewPatches(clock: gsap.core.Timeline, hero: HTMLElement, layer: Element, most: number) {
  const taken = new Map<Element, Box>();
  const nextShape = gsap.utils.shuffle([...PATCHES]);
  const nextTint = gsap.utils.shuffle([...TINTS]);
  let count = 0;

  const sew = () => {
    clock.call(sew, undefined, clock.time() + gsap.utils.random(0.9, 1.7));
    if (taken.size >= most) return;
    const rows = nextShape[count % nextShape.length];
    const room = findRoom(hero, rows, taken.values());
    // Counted either way, so a shape that does not fit makes way for a smaller one.
    count++;
    if (!room) return;

    const patch = document.createElementNS(SVG, 'g');
    patch.setAttribute('transform', `translate(${room.x} ${room.y})`);
    patch.setAttribute('stroke', nextTint[count % nextTint.length]);
    rows.forEach((row, r) =>
      [...row].forEach((mark, c) => {
        if (mark !== 'x') return;
        const [x, y, end] = [c * CELL + 3, r * CELL + 3, CELL - 6];
        for (const d of [`M${x} ${y + end}l${end} ${-end}`, `M${x} ${y}l${end} ${end}`]) {
          const leg = document.createElementNS(SVG, 'path');
          leg.setAttribute('d', d);
          patch.append(leg);
        }
      }),
    );
    layer.append(patch);
    taken.set(patch, room.box);

    const legs = [...patch.children];
    clock.add(
      gsap
        .timeline({
          defaults: { ease: 'none', duration: 0.14 },
          onComplete: () => {
            patch.remove();
            taken.delete(patch);
          },
        })
        .fromTo(legs, { drawSVG: '0% 0%', autoAlpha: 0 }, { drawSVG: '0% 100%', autoAlpha: 1, stagger: 0.07 })
        .to(legs, { drawSVG: '100% 100%', autoAlpha: 0, stagger: 0.03 }, `+=${gsap.utils.random(3.5, 6)}`),
      clock.time(),
    );
  };

  sew();
  return () => layer.replaceChildren();
}

/** Ways across the paper as shares of its size. They start and end outside it, and loop once like slack thread. */
const ROUTES = [
  [[-0.08, 0.5], [0.06, 0.28, 0.2, 0.3, 0.32, 0.38], [0.46, 0.47, 0.56, 0.3, 0.48, 0.26], [0.4, 0.23, 0.4, 0.42, 0.56, 0.4], [0.74, 0.38, 0.84, 0.2, 1.1, 0.42]],
  [[1.08, 0.84], [0.96, 0.98, 0.84, 0.95, 0.72, 0.9], [0.58, 0.84, 0.54, 1, 0.62, 0.99], [0.7, 0.98, 0.62, 0.84, 0.46, 0.9], [0.28, 0.97, 0.12, 1, -0.1, 0.8]],
  [[1.08, 0.3], [0.94, 0.4, 0.9, 0.26, 0.76, 0.34], [0.62, 0.42, 0.58, 0.24, 0.66, 0.25], [0.74, 0.27, 0.62, 0.44, 0.42, 0.36], [0.24, 0.28, 0.1, 0.24, -0.1, 0.44]],
];

/** On phones the words fill the width, so the needle keeps below them and only takes the high routes. */
function roomFor(hero: HTMLElement) {
  const intro = hero.querySelector<HTMLElement>('[data-intro]');
  if (hero.offsetWidth > 820 || !intro) return { top: 0, routes: ROUTES };
  return { top: intro.offsetTop + intro.offsetHeight, routes: [ROUTES[0], ROUTES[2]] };
}

const THREADS = ['#061cfb', '#f28019', '#476b3b'];

/** Pixels: how fast the needle goes, how much thread it pulls, and how long it is. */
const SPEED = 260;
const TAIL = 380;
const NEEDLE_SCALE = 8;
const NEEDLE_LENGTH = 5 * NEEDLE_SCALE;

/** A needle pulls a length of thread across, behind everything else. */
export function sendNeedle(clock: gsap.core.Timeline, hero: HTMLElement, sewing: Element) {
  const tail = sewing.querySelector('[data-tail]') as SVGPathElement;
  const needle = sewing.querySelector('[data-needle]') as SVGGElement;
  let count = 0;

  const send = () => {
    const { offsetWidth: width, offsetHeight: height } = hero;
    const { top, routes } = roomFor(hero);
    const toY = (share: number) => (top ? top + (share - 0.2) * (height - top) : share * height);
    const place = (numbers: number[]) => numbers.map((n, i) => (i % 2 ? toY(n) : n * width).toFixed(1)).join(' ');
    const [start, ...curves] = routes[count % routes.length];
    tail.setAttribute('d', `M${place(start)}${curves.map((curve) => `C${place(curve)}`).join('')}`);
    tail.setAttribute('stroke', THREADS[count % THREADS.length]);
    count++;

    const length = tail.getTotalLength();
    const eye = { at: 0 };
    const show = () => {
      const front = Math.min(eye.at, length);
      const back = Math.max(0, eye.at - TAIL);
      tail.style.strokeDasharray = `${Math.max(0, front - back)} ${length * 2}`;
      tail.style.strokeDashoffset = `${-back}`;
      const from = tail.getPointAtLength(front);
      const to = tail.getPointAtLength(Math.min(length, front + NEEDLE_LENGTH));
      // Past the end both points are the same, and the needle is out of sight.
      needle.style.visibility = front < length - 1 ? 'inherit' : 'hidden';
      const angle = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI - 90;
      needle.setAttribute('transform', `translate(${from.x} ${from.y}) rotate(${angle}) scale(${NEEDLE_SCALE}) translate(0 5)`);
    };
    show();
    sewing.setAttribute('visibility', 'visible');
    clock.add(
      gsap.to(eye, {
        at: length + TAIL,
        duration: (length + TAIL) / SPEED,
        ease: 'sine.inOut',
        onUpdate: show,
        onComplete: () => {
          sewing.setAttribute('visibility', 'hidden');
          clock.call(send, undefined, clock.time() + 3);
        },
      }),
      clock.time(),
    );
  };

  send();
  return () => sewing.setAttribute('visibility', 'hidden');
}
