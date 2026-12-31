import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { COUNTRIES, countryNames } from './countries.ts';
import { linksOf, profileFrame } from './shop.ts';
import { forVisitors, MOST_SHOPS, nearFirst, NEW_SHOP, parseShops, problemsOf, readAccount, readWebsite, type Shop, SHOPS, showShop } from './shopList.ts';

const mine: Shop = { ...NEW_SHOP, instagram: 'a.b', name: 'A', country: 'JP', note: { en: 'Makes a', vi: 'Làm a' } };

test('every country has a flag, and every flag a country', () => {
  assert.deepEqual(readdirSync('public/flags').sort(), COUNTRIES.map((code) => `${code.toLowerCase()}.svg`).sort());
});

test('every country has a name in both languages', () => {
  for (const locale of ['en', 'vi']) {
    for (const [code, name] of Object.entries(countryNames(locale))) assert.notEqual(name, code, `${locale}: ${code}`);
  }
});

test('the ready-made shops can be shown as they are', () => {
  assert.deepEqual(parseShops(SHOPS), SHOPS);
});

test('only links to what a shop has and is turned on', () => {
  const hrefs = (shop: Shop) => linksOf(showShop(shop, 'en', countryNames('en'))).map(({ href }) => href);
  assert.deepEqual(hrefs(mine), ['https://www.instagram.com/a.b/']);
  const all: Shop = { ...mine, tiktok: 'c', website: 'https://a.example/', on: ['tiktok', 'threads', 'website'] };
  assert.deepEqual(hrefs(all), ['https://www.instagram.com/a.b/', 'https://www.tiktok.com/@c', 'https://www.threads.com/@a.b', 'https://a.example/']);
  assert.deepEqual(hrefs({ ...all, on: ['threads'] }), ['https://www.instagram.com/a.b/', 'https://www.threads.com/@a.b']);
  assert.deepEqual(hrefs(NEW_SHOP), []);
  assert.equal(profileFrame('a.b'), 'https://www.instagram.com/a.b/embed/');
});

test('reads accounts the way people type and paste them', () => {
  for (const typed of ['a.b_1', ' @A.b_1 ', 'instagram.com/a.b_1', 'https://www.instagram.com/a.b_1/?igsh=abc%3D', 'https://m.instagram.com/a.b_1/reels/']) {
    assert.equal(readAccount(typed, 'instagram'), 'a.b_1', typed);
  }
  assert.equal(readAccount('https://www.tiktok.com/@c.d?_t=1&_r=1', 'tiktok'), 'c.d');
  for (const typed of ['', '@', 'two words', 'https://www.instagram.com/p/abc/', 'https://www.instagram.com/', 'https://example.com/a', 'https://instagram.com.example.com/a', 'https://www.tiktok.com/@a', 'javascript:alert(1)//a']) {
    assert.equal(readAccount(typed, 'instagram'), null, typed);
  }
  assert.equal(readAccount('https://vt.tiktok.com/ZSabc/', 'tiktok'), null);
});

test('reads the address of a website', () => {
  assert.equal(readWebsite(' a-shop.example/buy?x=1 '), 'https://a-shop.example/buy?x=1');
  assert.equal(readWebsite('http://a.example'), 'http://a.example/');
  for (const typed of ['', 'shop', 'two words', 'javascript:alert(1)', 'https://', 'mailto:a@b.example', 'ftp://a.example', `a.example/${'x'.repeat(300)}`]) assert.equal(readWebsite(typed), null, typed);
});

test('says what each field needs', () => {
  assert.deepEqual(problemsOf(mine, []), {});
  assert.deepEqual(problemsOf(NEW_SHOP, []), { instagram: 'account', name: 'empty', country: 'empty', noteEn: 'empty', noteVi: 'empty' });
  const wrong: Shop = { ...mine, instagram: '@A.B', tiktok: 'two words', on: ['tiktok', 'website'] };
  assert.deepEqual(problemsOf(wrong, [mine]), { instagram: 'twice', tiktok: 'account', website: 'account' });
  assert.deepEqual(problemsOf({ ...wrong, on: [] }, []), {}, 'what is off needs nothing');
});

test('keeps only whole lists, in their short form', () => {
  assert.deepEqual(parseShops([]), []);
  assert.deepEqual(parseShops([{ ...mine, instagram: 'https://www.instagram.com/a.b/?x=1', name: '  A ', more: 1, on: ['other'] }]), [mine]);
  assert.deepEqual(parseShops([{ ...mine, tiktok: '@cd', website: 'a.example' }]), [{ ...mine, tiktok: 'cd', website: 'https://a.example/' }], 'keeps what is off');
  const wrong = [null, 'x', {}, [null], [{}], [mine, mine], [{ ...mine, country: 'toString' }], [{ ...mine, on: 'tiktok' }], [{ ...mine, city: null }], [{ ...mine, note: { en: 'x'.repeat(500), vi: 'x' } }], [{ ...mine, tiktok: 'https://example.com/@a', on: ['tiktok'] }], [{ ...mine, website: 'javascript:alert(1)', on: ['website'] }]];
  for (const value of [...wrong, Array.from({ length: MOST_SHOPS + 1 }, (_, i) => ({ ...mine, instagram: `a${i}` }))]) assert.equal(parseShops(value), null, JSON.stringify(value)?.slice(0, 80));
});

test('shows a shop in the language of the reader', () => {
  const show = (shop: Shop, locale: string) => {
    const { place, note } = showShop(shop, locale, countryNames(locale));
    return [place, note];
  };
  const city = { en: 'Hanoi', vi: 'Hà Nội' };
  assert.deepEqual(show({ ...mine, country: 'VN', city }, 'en'), ['Hanoi, Vietnam', 'Makes a']);
  assert.deepEqual(show({ ...mine, country: 'VN', city }, 'vi'), ['Hà Nội, Việt Nam', 'Làm a']);
  assert.deepEqual(show({ ...mine, city: { en: 'Sapporo', vi: '' } }, 'vi'), ['Sapporo, Nhật Bản', 'Làm a']);
  assert.deepEqual(show(mine, 'en'), ['Japan', 'Makes a']);
});

test('visitors only learn how many shops are still to come', () => {
  const later: Shop = { ...mine, soon: true, instagram: 'later', name: 'Later' };
  const { open, soon } = forVisitors([later, mine], 'en', countryNames('en'));
  assert.deepEqual([open.map(({ name }) => name), soon], [['A'], 1]);
  assert.deepEqual(parseShops([later]), [later]);
});

test('shops in Vietnam come first for Vietnamese readers, and none is lost', () => {
  assert.deepEqual(nearFirst(SHOPS, 'en'), SHOPS);
  const vi = nearFirst(SHOPS, 'vi').map(({ country }) => country === 'VN');
  assert.equal(vi.length, SHOPS.length);
  assert.equal(vi.lastIndexOf(true), vi.filter(Boolean).length - 1);
});
