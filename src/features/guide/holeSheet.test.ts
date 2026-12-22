import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import type { CardSettings, Design } from '../design/types.ts';

// Resolves the "@/" alias and extensionless imports the way Next.js does.
registerHooks({
  resolve(specifier, context, next) {
    const target = specifier.startsWith('@/') ? new URL(`../../${specifier.slice(2)}`, import.meta.url).href : specifier;
    const isLocal = target.startsWith('.') || target.startsWith('file:');
    return next(isLocal && !/\.\w+$/.test(target) ? `${target}.ts` : target, context);
  },
});

const { planHoleSheet } = await import('./holeSheet.ts');
const { holeSheetPdf } = await import('./holeSheetPdf.ts');
const { CARD_SIZE_IDS, cardSize } = await import('../design/cards.ts');
const { gridFromRows } = await import('../stitch/grid.ts');

const grid = gridFromRows(['##', '##']);
const designOf = (card: Partial<CardSettings> = {}, angle = 0): Design => ({
  card: { size: 'a5', orientation: 'portrait', color: 'white', ...card },
  photo: null,
  patterns: [{ id: 'a', spec: { kind: 'motif', motif: 'heart' }, thread: '321', cell: 2, x: 10, y: 20, angle }],
});

test('the outline has the size of the card and fits on the page, for every card', () => {
  for (const size of CARD_SIZE_IDS) {
    for (const orientation of ['portrait', 'landscape'] as const) {
      const design = designOf({ size, orientation });
      const { page, card } = planHoleSheet(design, [grid]);
      const { width, height } = cardSize(design.card);
      assert.deepEqual([card.width, card.height], [width, height]);
      assert.ok(card.x + width <= page.width && card.y + height <= page.height, `${size} ${orientation}`);
    }
  }
});

test('holes keep their place on the card', () => {
  const { card, holes } = planHoleSheet(designOf(), [grid]);
  assert.equal(holes.length, 9);
  assert.deepEqual([holes[0].x - card.x, holes[0].y - card.y], [10, 20]);
  assert.deepEqual([holes[8].x - card.x, holes[8].y - card.y], [14, 24]);
});

test('a turned pattern turns around its own middle', () => {
  const { card, holes } = planHoleSheet(designOf({}, 90), [grid]);
  assert.ok(Math.abs(holes[0].x - card.x - 14) < 1e-9 && Math.abs(holes[0].y - card.y - 20) < 1e-9);
});

test('the PDF has a dot for every hole and correct object positions', () => {
  const sheet = planHoleSheet(designOf(), [grid]);
  const text = new TextDecoder('latin1').decode(holeSheetPdf(sheet, null));
  assert.match(text, /MediaBox \[0 0 595\.275591 841\.889764\]/);
  assert.equal(text.split('1 J 0.6 w\n')[1].match(/ l S/g)?.length, 9);
  const [table] = text.split('xref\n')[1].split('trailer');
  table.match(/\d{10} 00000 n/g)!.forEach((line, i) => assert.ok(text.startsWith(`${i + 1} 0 obj`, Number(line.slice(0, 10)))));
});
