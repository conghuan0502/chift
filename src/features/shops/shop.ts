interface Places {
  /** Without the @. */
  instagram: string;
  /** Can be another name than on Instagram. Empty when there is none, like the website. */
  tiktok: string;
  /** Threads always has the name of the Instagram account. */
  threads: boolean;
  website: string;
}

/** A shop as people see it, in their language, with only the places that are turned on. */
export interface ShownShop extends Places {
  name: string;
  country: string;
  countryName: string;
  place: string;
  note: string;
}

export type ShopPlatform = 'Instagram' | 'TikTok' | 'Threads' | 'Website';

/** Where a shop can be found, Instagram first. */
export function linksOf({ instagram, tiktok, threads, website }: Places) {
  const links: { platform: ShopPlatform; href: string }[] = [];
  if (instagram) links.push({ platform: 'Instagram', href: `https://www.instagram.com/${instagram}/` });
  if (tiktok) links.push({ platform: 'TikTok', href: `https://www.tiktok.com/@${tiktok}` });
  if (instagram && threads) links.push({ platform: 'Threads', href: `https://www.threads.com/@${instagram}` });
  if (website) links.push({ platform: 'Website', href: website });
  return links;
}

/** The page Instagram offers for showing a profile inside another one: the picture, the numbers and the latest six posts. */
export const profileFrame = (instagram: string) => `https://www.instagram.com/${instagram}/embed/`;
