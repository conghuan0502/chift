export const SPLASH_ID = 'splash';

/** Remembers that someone has seen it. */
const SEEN = 'chift-splash';
const OPENED = 'splashopened';

/** Milliseconds from the first paint on: when it stops waiting for the cards to load, and when it goes even without our code. */
export const PATIENCE = 2200;
const RESCUE = 2900;

/** Browsers that do not tell when they first painted start counting after this many milliseconds. */
const NO_PAINT = 1500;

/**
 * Shows the splash before the first paint, to people who are new here, and starts counting once it is
 * really on the screen. It takes itself away when the rest of the code is late, so a slow connection
 * never leaves anyone looking at a curtain.
 */
export const SPLASH_SCRIPT = `(()=>{
var s=document.getElementById('${SPLASH_ID}'),d=s.dataset;
try{
if(location.hash||matchMedia('(prefers-reduced-motion: reduce)').matches||localStorage.getItem('${SEEN}'))return;
}catch(e){return}
d.state='on';
var count=()=>{
if(d.since)return;
d.since=performance.now();
setTimeout(()=>{if(d.state==='on'){delete d.state;dispatchEvent(new Event('${OPENED}'))}},${RESCUE});
};
setTimeout(count,${NO_PAINT});
try{new PerformanceObserver(count).observe({type:'paint',buffered:true})}catch(e){}
})()`;

/** True while the page is still covered. */
export const isCovered = () => ['on', 'closing'].includes(document.getElementById(SPLASH_ID)?.dataset.state ?? '');

export function onUncovered(act: () => void) {
  window.addEventListener(OPENED, act, { once: true });
  return () => window.removeEventListener(OPENED, act);
}

/** Our code is here and will uncover the page itself, so the script no longer has to. */
export const takeOver = (splash: HTMLElement) => void (splash.dataset.state = 'closing');

/** Whoever has seen the cards does not get them again. When they came too late, there is another chance next time. */
export function remember() {
  try {
    localStorage.setItem(SEEN, '1');
  } catch {
    // Without storage it plays each time.
  }
}

/** From here on the page shows through and can be used. */
export function uncover(splash: HTMLElement) {
  splash.dataset.state = 'open';
  window.dispatchEvent(new Event(OPENED));
}
