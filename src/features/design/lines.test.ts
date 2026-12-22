import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

// Resolves extensionless imports the way Next.js does.
registerHooks({
  resolve(specifier, context, next) {
    return next(specifier.startsWith('.') && !/\.\w+$/.test(specifier) ? `${specifier}.ts` : specifier, context);
  },
});
const { LINE_COLOR_IDS, LINE_IDS, linesOf, visibleLineColor } = await import('./lines.ts');
const { CARD_COLOR_IDS, CARD_SIZE_IDS, cardSize } = await import('./cards.ts');

test('lines stay on the card and sit in its middle, on every card', () => {
  for (const size of CARD_SIZE_IDS) {
    for (const orientation of ['portrait', 'landscape'] as const) {
      for (const lines of LINE_IDS) {
        const card = { size, orientation, color: 'white', lines } as const;
        const { width, height } = cardSize(card);
        const drawn = linesOf(card);
        assert.ok(drawn.length > 2);
        for (const l of drawn) assert.ok(l.x1 >= -1 && l.y1 >= -1 && l.x2 <= width + 1 && l.y2 <= height + 1, `${lines} ${size}`);
        const ys = drawn.filter((l) => l.y1 === l.y2).map((l) => l.y1);
        assert.ok(Math.abs(Math.min(...ys) - (height - Math.max(...ys))) < 0.001, `${lines} ${size}`);
      }
    }
  }
  assert.deepEqual(linesOf({ size: 'a5', orientation: 'portrait', color: 'white' }), []);
});

test('lines that would not show get another colour', () => {
  assert.equal(visibleLineColor('blue', 'white'), 'blue');
  assert.equal(visibleLineColor('blue', 'navy'), 'white');
  assert.equal(visibleLineColor('white', 'ivory'), 'black');
  for (const color of CARD_COLOR_IDS) {
    for (const id of LINE_COLOR_IDS) {
      const shown = visibleLineColor(id, color);
      assert.equal(visibleLineColor(shown, color), shown, `${id} on ${color}`);
    }
  }
});
