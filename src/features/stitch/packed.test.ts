import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MOTIF_IDS, motifGrid } from './motifs.ts';
import { packGrid, unpackGrid } from './packed.ts';

test('a packed chart comes back the same', () => {
  for (const id of MOTIF_IDS) assert.deepEqual(unpackGrid(packGrid(motifGrid(id))), motifGrid(id), id);
});
