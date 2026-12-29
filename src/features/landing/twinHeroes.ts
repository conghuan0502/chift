import { gridFromRows } from '@/features/stitch/grid';
import { type Leg, planSequence } from '@/features/stitch/sequence';
import { HERO_WIDTH } from './heroPlaces';

const blank = (rows: number) => Array<string>(rows).fill('.'.repeat(HERO_WIDTH));

/*
 * Topstitch, slender and not impressed, who points to the right. One long red thread is wound around his black suit, and on his back is a sword made of a needle, with a button to guard the hand.
 * Every letter is a thread, see THREADS. s black, d its shade, l its light, r red, a its shade, g its light, f skin, h its shade, i the freckles,
 * y hair and the button, q its shade, j its light, t the needle, u its light, w the eyes, c the edge, k the ink around everything.
 * The edge is white, because the street is dark behind the suit.
 */

const BODY = [
  ...blank(3),
  '.........................................................ccc.............................',
  '........................................................ckkkcc...........................',
  '.......................................................ckkkkkkc..........................',
  '......................................................ckktttkkkc.........................',
  '.....................................................ckktuutttkkc........................',
  '.....................................................ckktuutttkkc........................',
  '.....................................................ckkttkkttkkc........................',
  '.....................................................ckkttkkttkkc........................',
  '.....................................................ckkttttttkkc........................',
  '.....................................................ckkkttttkkc.........................',
  '....................................................ckkrakkkkkc..........................',
  '...................................................ckkrgrkkkkc...........................',
  '..................................................ckkrargkkcc............................',
  '..................................................ckkgrarkkc.............................',
  '................................................cckkargrkkc..............................',
  '..............................................cckkkgrarkkc...............................',
  '.............................................ckkkkkrgrakkc...............................',
  '..................................cccccc....ckkkyyykkgkkc................................',
  '.................................ckkkkkkc..ckkyyyyyyqkkc.................................',
  '................................cksssssskcckkyjjjyyyyqkkc................................',
  '................................cksssssskcckkyyyyyyyyqkkc................................',
  '................................cksssssskcckkyyykykyyqkkc................................',
  '................................cksssssskcckkqyyyyyyqqkkc................................',
  '...............................ckssssslsskcckkqyyyyqqqkkc................................',
  '...............................ckssssslsskckktkqqqqqqkkc.................................',
  '..............................cckssssslsskckktukkkkkkkc..................................',
  '.............................ckkkkkkkkkkkskktuutlkkkkc...................................',
  '............................ckkssskssssssssskuutkkccc....................................',
  '...........................ccklssskssssssssskutlkkc......................................',
  '..........................ckklsssskssssssssrktlkkc.......................................',
  '.........................ckslssssklsssssssrrktlkkc.......................................',
  '........................ckllsssskslssssssrrsklkkc........................................',
  '.......................ckllssssksslsssssrrsktkkc.........................................',
  '......................ckllssskkdsssssssrrssklkkc.........................................',
  '.....................ckllssskckdssssssrrssrkkkc..........................................',
  '....................ckllssskcckddssssrrssrrkkc...........................................',
  '...................ckslssskc.ckddsssrrssrrskkc...........................................',
  '...................ckssssskc.ckddssrrssrrskkc............................................',
  '....................ckssdsskc.ckdsrrssrrsskc.............................................',
  '.....................cksddsskcckdrrssrrssskc.............................................',
  '......................cksddsskckrrsrrssssskc.............................................',
  '.......................cksddsskkrrrrrrrrrkc..............................................',
  '........................cksddskkkaaaaaaaakc..............................................',
  '.........................cksdkfffkgggggggkc..............................................',
  '..........................ckkfffffkrrrrrrkc..............................................',
  '...........................ckfffffkaaaaaakc..............................................',
  '...........................ckffhhhkggggggkc..............................................',
  '............................ckfffkssssssskc..............................................',
  '...........................ckkkkksssssssskc..............................................',
  '..........................ckkttkdsssssssskkc.............................................',
  '..........................ckktukkkkkkkkkkskc.............................................',
  '.........................ckkttukslsskdssrskc.............................................',
  '........................ckkttuukslsdkddsrskc.............................................',
  '........................ckktuutkslsdkkdsrskc.............................................',
  '.......................ckkttuttkllsdkkdsrrkc.............................................',
  '......................ckkttuutkslssdkkdssrskc............................................',
  '......................ckktuutlkslssdkkdssrskc............................................',
  '.....................ckkttuutkkslssdkkddsrskc............................................',
  '.....................ckktuutlkkslsdkcckdsrskc............................................',
  '....................ckkttutlkkkslsdkcckdsrskc............................................',
  '...................ckkttuutkkckslsdkcckdsrskc............................................',
  '...................ckktuutlkkkslssdkcckdsrrskc...........................................',
  '...................ckktutlkkckslssdkcckdssrskc...........................................',
  '..................ckktuutkkcckslssdkcckddsrskc...........................................',
  '..................ckkuutkkc.ckslsdkc..ckdsrskc...........................................',
  '..................ckkutkkc..ckslsdkc..ckrrrrkc...........................................',
  '.................ckkttkkc...ckslsdkc..ckaaaakc...........................................',
  '.................ckktkkc....ckslsdkc..ckggggkc...........................................',
  '..................ckkkc.....ckllsdkc..ckrrrrrkc..........................................',
  '...................ckc......cklssdkc...ckaaaakc..........................................',
  '....................c......ckslsddkc...ckggggkc..........................................',
  '...........................ckslsdkc....ckrrrrkc..........................................',
  '...........................ckslsdkc....ckaaaakc..........................................',
  '...........................ckslsdkc....ckggggkc..........................................',
  '...........................ckslsdkc.....ckrrrkc..........................................',
  '...........................ckslsdkc.....ckaaaakc.........................................',
  '...........................ckslsdkc.....ckggggkc.........................................',
  '...........................cksldkc......ckrrrrkc.........................................',
  '...........................ckssdkc.......ckaaakc.........................................',
  '...........................ckkkkkc.......ckkkkkc.........................................',
  '..........................ckrrrrrkc......ckrrrrkc........................................',
  '........................cckgrrrrrkc......ckrrrrgkcc......................................',
  '.....................ccckkggrrrrrkc......ckrrrrggkkcccc..................................',
  '...................cckkkggggrrrrrkc......ckrrrrggggkkkkc.................................',
  '..................ckkrrrrrrrrrrrrkc......ckrrrrrrrrrrrrkc................................',
  '.................ckaaaaaaaaaaaaaakc......ckaaaaaaaaaaaaakc...............................',
  '..................ckkkkkkkkkkkkkkc........ckkkkkkkkkkkkkc................................',
  '...................cccccccccccccc..........ccccccccccccc.................................',
];

const HEAD = [
  '................................c.....cc....c............................................',
  '...............................ckcc..ckkcccckc...........................................',
  '..............................ckykkcckyykkkkykc..........................................',
  '...........................cccckjyykkyjyyyyyjkc..........................................',
  '..........................ckkkkkyjqyyyjyqyyjykccc........................................',
  '.........................ckyyyyyyjqyyyjyqyjjykkkkc.......................................',
  '..........................ckyjqyyyjqyyjyqyjyyqyyykc......................................',
  '..........................cckyjqqyjqyyjyqjyyqyyykc.......................................',
  '.........................ckkkyyjqqyqqyyqqyyqyyyykc.......................................',
  '........................ckyqqqyyyyyyyyyyyyyyyyykc........................................',
  '.........................ckyyyqqyyyykkkyyykkkyykc........................................',
  '..........................ckyyyyyykkfffkkkfffkkc.........................................',
  '...........................ckqqqqkqqqfffqqqqfkc..........................................',
  '...........................ckqqqqkqqqqfqqqqffkc..........................................',
  '...........................ckqqqqkhhhffhhhhffkc..........................................',
  '..........................ckkqqqkhhhhffhhhhffkc..........................................',
  '..........................ckfkkkfwwkkffwwkkffkc..........................................',
  '..........................ckfkfffwwkkfhwwkkffkc..........................................',
  '..........................ckfkhfffffffhffffffkc..........................................',
  '...........................ckfkhfiffifhhffiffk...........................................',
  '............................ckkhhffifffffffffk...........................................',
  '.............................ckhhhffffffffffk............................................',
  '..............................ckhhhkkkkkkfffk............................................',
  '...............................ckhhhffffffffk............................................',
  '................................ckhhhhhhhffk.............................................',
  '..................................khhhhhffk..............................................',
  '...................................kkkkkkkc..............................................',
];

const ARM = [
  ...blank(23),
  '.........................................................................cc..............',
  '........................................................................ckkc.............',
  '.......................................................................ckffkc............',
  '.......................................................................ckffkc............',
  '.......................................................................ckffkc............',
  '.......................................................................ckffkc............',
  '.......................................................................ckffkccccccccc....',
  '.................................................cccccccccccccccccccccckffffkkkkkkkkkc...',
  '........................................kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkfffffffffffffkc..',
  '.......................................kssssssssssssssssragragragragrakffffffffffffffkc..',
  '.......................................ksssrrrrrrrrrrrrrragragragragrakffffffffffffffkc..',
  '.......................................kddddddddddddddddragragragragrakfffffhhhkkkkkkc...',
  '........................................kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkfhhhhhhkcccccc....',
  '.................................................cccccccccccccccccccccckkffffkc..........',
  '.......................................................................cckkkkc...........',
  '.........................................................................cccc............',
];

/** The same for both, because they are twins. */
const THREADS: Record<string, string> = {
  s: '#2d2a33',
  d: '#1d1a22',
  l: '#6d6878',
  r: '#dc1f30',
  a: '#930f1f',
  g: '#ff625c',
  f: '#f0bd92',
  h: '#c78960',
  i: '#d9744f',
  y: '#f4d27c',
  q: '#b98434',
  j: '#fff0bf',
  t: '#8f98aa',
  u: '#e6eaf0',
  w: '#ffffff',
  c: '#fbfaf7',
  k: '#0f0c12',
};

/** The half stitches of one colour, in the order they are sewn. */
export interface Patch {
  color: string;
  legs: Leg[];
}

/** One part that moves by itself, and the place it takes, in stitches from the left and the top of the hero. */
export interface HeroPart {
  patches: Patch[];
  box: { x: number; y: number; width: number; height: number };
}

/** Threads reach a little over the edge of their square. */
const MARGIN = 0.5;

function partFrom(rows: string[]): HeroPart {
  const letters = [...new Set(rows.join(''))].filter((letter) => letter !== '.');
  const filled = rows.flatMap((row, y) => (/[^.]/.test(row) ? [y] : []));
  const left = Math.min(...filled.map((y) => rows[y].search(/[^.]/)));
  const right = Math.max(...filled.map((y) => rows[y].replace(/\.+$/, '').length));
  const top = filled[0];
  const bottom = filled[filled.length - 1] + 1;
  return {
    // How it is sewn follows in planHeroes.
    patches: letters.map((letter) => ({ color: THREADS[letter], legs: [] })),
    box: { x: left - MARGIN, y: top - MARGIN, width: right - left + 2 * MARGIN, height: bottom - top + 2 * MARGIN },
  };
}

/** From back to front. */
export const PARTS = ['body', 'head', 'arm'] as const;
export type PartName = (typeof PARTS)[number];
/** The twin is the same hero, drawn the other way around. */
export const HERO: Record<PartName, HeroPart> = { body: partFrom(BODY), head: partFrom(HEAD), arm: partFrom(ARM) };

async function plan() {
  for (const [name, rows] of Object.entries({ body: BODY, head: HEAD, arm: ARM })) {
    for (const patch of HERO[name as PartName].patches) {
      patch.legs = planSequence(gridFromRows(rows.map((row) => row.replace(/./g, (square) => (THREADS[square] === patch.color ? '#' : '.'))))).legs;
      await new Promise((done) => setTimeout(done));
    }
  }
}
let planned: Promise<void> | undefined;
/** Works out how the heroes are sewn. That takes a while, so it goes colour by colour, and the page can be scrolled in between. */
export const planHeroes = () => (planned ??= plan());
