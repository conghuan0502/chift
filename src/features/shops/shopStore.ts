import path from 'node:path';
import { savedList } from '../../lib/savedList.ts';
import { countryNames } from './countries.ts';
import { forVisitors, parseShops, SHOPS } from './shopList.ts';

export const SHOPS_TAG = 'shops';

const shops = savedList({
  name: 'shops/shops.json',
  file: path.join(/* turbopackIgnore: true */ process.env.SHOPS_FILE ?? path.join(process.cwd(), 'data', 'shops.json')),
  tag: SHOPS_TAG,
  parse: parseShops,
  ready: SHOPS,
});

export const readShops = shops.read;
export const writeShops = shops.write;

/** Every shop in the language of the reader, for the landing page and the Shops page. */
export async function shownShops(locale: string) {
  return forVisitors(await shops.forPage(), locale, countryNames(locale));
}
