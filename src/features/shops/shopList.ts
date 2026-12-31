import { type Country, isCountry } from './countries.ts';
import type { ShownShop } from './shop.ts';

/** The same words in each language of the site. */
interface Words {
  en: string;
  vi: string;
}

/** What a shop can have besides Instagram, which every card starts with. */
export const EXTRAS = ['tiktok', 'threads', 'website'] as const;
export type Extra = (typeof EXTRAS)[number];

/** A shop as it is kept, and as it is filled in on the review page. */
export interface Shop {
  /** Visitors only see a place for it that says it is coming. */
  soon: boolean;
  instagram: string;
  tiktok: string;
  website: string;
  /** The ones that show on the card. What is off keeps its address, for when it is turned on again. */
  on: Extra[];
  name: string;
  /** Empty only while it is filled in. */
  country: Country | '';
  /** Can be empty, or in one language when it is the same in both. */
  city: Words;
  note: Words;
}

export const MOST_SHOPS = 40;
export const LONGEST = { name: 50, city: 50, note: 120, website: 200 };

export const NEW_SHOP: Shop = { soon: false, instagram: '', tiktok: '', website: '', on: [], name: '', country: '', city: { en: '', vi: '' }, note: { en: '', vi: '' } };

/** What is shown until the owner saves a list on the review page. All of them were found taking orders or selling online in December 2026. */
export const SHOPS: Shop[] = [
  {
    soon: false, instagram: 'fo.tera', tiktok: 'foterashop', website: 'https://fotera-vn.netlify.app/', on: ['tiktok', 'threads', 'website'], name: 'Fotera', country: 'VN', city: { en: 'Ho Chi Minh City', vi: 'TP. Hồ Chí Minh' },
    note: { en: 'Photo frames with your own words stitched by hand, in the thread colour you pick.', vi: 'Khung ảnh thêu tay theo chữ của riêng bạn, với màu chỉ bạn chọn.' },
  },
  {
    soon: true, instagram: 'ladylaurenstitching', tiktok: 'ladylaurenstitching', website: 'https://www.etsy.com/shop/LadyLaurenStitching', on: ['tiktok', 'threads', 'website'], name: 'Lady Lauren Stitching', country: 'US', city: { en: 'Utah', vi: '' },
    note: { en: 'Embroiders straight onto printed photos. Custom orders go through a waiting list.', vi: 'Thêu thẳng lên ảnh in. Muốn đặt riêng thì đăng ký vào danh sách chờ.' },
  },
  {
    soon: true, instagram: 'sewcross', tiktok: '', website: '', on: [], name: 'Sew Cross', country: 'GB', city: { en: 'Scotland', vi: '' },
    note: { en: 'Cross stitch portraits of couples and families, made to order.', vi: 'Chân dung các cặp đôi và gia đình bằng mũi chữ thập, làm theo đơn đặt.' },
  },
  {
    soon: true, instagram: 'taycraftvn', tiktok: 'taycraftvn', website: 'https://www.taycraftvn.com/', on: ['tiktok', 'threads', 'website'], name: 'TAY Craft', country: 'VN', city: { en: 'Hanoi', vi: 'Hà Nội' },
    note: { en: 'Hand-embroidered jewellery, bags and gifts, and kits to sew yourself.', vi: 'Trang sức, túi và quà tặng thêu tay, cùng các bộ kit để bạn tự thêu.' },
  },
  {
    soon: true, instagram: 'color_stitch_jp', tiktok: 'color_stitch', website: 'https://color-stitch.jp/', on: ['tiktok', 'website'], name: 'color-stitch', country: 'JP', city: { en: 'Sapporo', vi: '' },
    note: { en: 'Turns a photo of your pet or family into lifelike embroidery.', vi: 'Biến ảnh thú cưng hoặc người thân thành tranh thêu y như thật.' },
  },
  {
    soon: true, instagram: 'juliana.naufel', tiktok: '', website: '', on: ['threads'], name: 'Juliana Naufel', country: 'BR', city: { en: 'São Paulo', vi: '' },
    note: { en: 'Embroiders on a photo of yours, after a call about the story behind it.', vi: 'Thêu lên ảnh của bạn, sau một cuộc gọi để nghe câu chuyện phía sau tấm ảnh.' },
  },
  {
    soon: true, instagram: 'stitchitbyjo', tiktok: 'stitchitbyjo', website: 'https://www.stitchitbyjo.com.au/', on: ['tiktok', 'website'], name: 'Stitch It By Jo', country: 'AU', city: { en: '', vi: '' },
    note: { en: 'Cross stitch portraits of families, pets, weddings and new babies.', vi: 'Chân dung gia đình, thú cưng, đám cưới và em bé bằng mũi chữ thập.' },
  },
  {
    soon: true, instagram: 'lyndasstitches', tiktok: '', website: '', on: [], name: 'Lynda’s Stitches', country: 'IE', city: { en: 'Laois', vi: '' },
    note: { en: 'Hand-stitched greeting cards and bookmarks. Send a message for a custom one.', vi: 'Thiệp và kẹp sách thêu tay. Nhắn tin cho shop nếu bạn muốn đặt riêng.' },
  },
  {
    soon: true, instagram: 'yhcrossstitchdesigns', tiktok: '', website: '', on: ['threads'], name: 'YH Cross Stitch Designs', country: 'CA', city: { en: 'Toronto', vi: '' },
    note: { en: 'Custom cross stitch portraits of families and homes, greeting cards and kits.', vi: 'Chân dung gia đình và ngôi nhà bằng mũi chữ thập, thiệp và bộ kit.' },
  },
  {
    soon: true, instagram: 'ibeticouldstitchthat', tiktok: '', website: 'https://www.christinakreitzer.com/', on: ['website'], name: 'Christina Kreitzer', country: 'US', city: { en: 'Portland, Oregon', vi: '' },
    note: { en: 'Turns your photo into a hand-embroidered picture in a hoop.', vi: 'Biến ảnh của bạn thành tranh thêu tay trong khung tròn.' },
  },
  {
    soon: true, instagram: 'nha.camp', tiktok: '', website: '', on: [], name: 'Nhà Cam.p Unique', country: 'VN', city: { en: 'Tuy Hoa and Saigon', vi: 'Tuy Hòa và Sài Gòn' },
    note: { en: 'Hand embroidery to order, and small crochet gifts.', vi: 'Nhận thêu tay theo yêu cầu, và có quà len móc nhỏ xinh.' },
  },
];

/** Pages of Instagram that look like the address of an account. */
const NOT_ACCOUNTS = ['p', 'reel', 'reels', 'tv', 'stories', 'explore', 'share', 'accounts', 'direct'];

const SITES = {
  instagram: { host: 'instagram.com', name: /^[\w.]{1,30}$/, path: /^\/([\w.]+)(?:\/|$)/ },
  tiktok: { host: 'tiktok.com', name: /^[\w.]{2,24}$/, path: /^\/@([\w.]+)(?:\/|$)/ },
};

/** The account in what someone typed or pasted: a name, with or without the @, or a link to the profile. Null when there is none. */
export function readAccount(typed: string, site: keyof typeof SITES): string | null {
  const { host, name, path } = SITES[site];
  const text = typed.trim();
  let account = text.replace(/^@/, '');
  if (text.includes('/')) {
    let address: URL;
    try {
      address = new URL(/^https?:/i.test(text) ? text : `https://${text}`);
    } catch {
      return null;
    }
    if (address.hostname.replace(/^(www|m)\./, '') !== host) return null;
    account = address.pathname.match(path)?.[1] ?? '';
    if (site === 'instagram' && NOT_ACCOUNTS.includes(account)) return null;
  }
  return name.test(account) ? account.toLowerCase() : null;
}

/** The address in what someone typed or pasted, with or without the https. Null when it is none. */
export function readWebsite(typed: string): string | null {
  const text = typed.trim();
  try {
    const { href, hostname, username } = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
    return /[^.]\.[^.]/.test(hostname) && !username && href.length <= LONGEST.website ? href : null;
  } catch {
    return null;
  }
}

/** The same shop without what does not belong: spaces around words, an @, or the rest of a link. */
export function tidyShop(shop: Shop): Shop {
  const line = (text: string) => text.trim().replace(/\s+/g, ' ');
  const words = ({ en, vi }: Words) => ({ en: line(en), vi: line(vi) });
  return {
    soon: shop.soon === true,
    instagram: readAccount(shop.instagram, 'instagram') ?? '',
    tiktok: readAccount(shop.tiktok, 'tiktok') ?? '',
    website: readWebsite(shop.website) ?? '',
    on: EXTRAS.filter((extra) => shop.on.includes(extra)),
    name: line(shop.name),
    country: shop.country,
    city: words(shop.city),
    note: words(shop.note),
  };
}

export type ShopProblems = Partial<Record<'instagram' | 'tiktok' | 'website' | 'name' | 'country' | 'noteEn' | 'noteVi', 'account' | 'twice' | 'empty'>>;

/** What keeps a shop from being shown, for each field. Empty when nothing does. */
export function problemsOf(shop: Shop, others: Shop[]): ShopProblems {
  const problems: ShopProblems = {};
  const { instagram, tiktok, website, on, name, note } = tidyShop(shop);
  if (!instagram) problems.instagram = 'account';
  else if (others.some((other) => other.instagram === instagram)) problems.instagram = 'twice';
  if (on.includes('tiktok') && !tiktok) problems.tiktok = 'account';
  if (on.includes('website') && !website) problems.website = 'account';
  if (!name) problems.name = 'empty';
  if (!isCountry(shop.country)) problems.country = 'empty';
  if (!note.en) problems.noteEn = 'empty';
  if (!note.vi) problems.noteVi = 'empty';
  return problems;
}

const areWords = (value: unknown, longest: number) => {
  const { en, vi } = (value ?? {}) as Partial<Words>;
  return [en, vi].every((text) => typeof text === 'string' && text.length <= longest);
};

/** Shops from outside, such as a request or a file, made whole again. Null when any of them cannot be shown. */
export function parseShops(value: unknown): Shop[] | null {
  if (!Array.isArray(value) || value.length > MOST_SHOPS) return null;
  const isWhole = (shop: Partial<Shop> | null) =>
    [shop?.instagram, shop?.tiktok, shop?.website, shop?.name].every((text) => typeof text === 'string') &&
    Array.isArray(shop!.on) && shop!.name!.length <= LONGEST.name && areWords(shop!.city, LONGEST.city) && areWords(shop!.note, LONGEST.note);
  if (!value.every(isWhole)) return null;
  const shops = (value as Shop[]).map(tidyShop);
  return shops.some((shop, i) => Object.keys(problemsOf(shop, shops.slice(0, i))).length) ? null : shops;
}

/** A shop in the language of the reader. `names` are those of the countries. */
export function showShop({ instagram, tiktok, website, on, name, country, city, note }: Shop, locale: string, names: Record<string, string>): ShownShop {
  const [mine, other] = locale === 'vi' ? (['vi', 'en'] as const) : (['en', 'vi'] as const);
  const countryName = country && names[country];
  const place = [city[mine] || city[other], countryName].filter(Boolean).join(', ');
  return {
    instagram,
    tiktok: on.includes('tiktok') ? tiktok : '',
    threads: on.includes('threads'),
    website: on.includes('website') ? website : '',
    name,
    country,
    countryName,
    place,
    note: note[mine] || note[other],
  };
}

/** Where most readers of a language are. */
const HOME: Record<string, Country> = { vi: 'VN' };

/** In the order of the owner, but those near the reader first. */
export function nearFirst(shops: Shop[], locale: string) {
  const near = ({ country }: Shop) => country === HOME[locale];
  return [...shops.filter(near), ...shops.filter((shop) => !near(shop))];
}

/** What visitors get: the shops that are open, and only how many are still to come. */
export function forVisitors(shops: Shop[], locale: string, names: Record<string, string>) {
  const open = nearFirst(shops.filter(({ soon }) => !soon), locale).map((shop) => showShop(shop, locale, names));
  return { open, soon: shops.length - open.length };
}
