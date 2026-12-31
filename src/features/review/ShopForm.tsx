'use client';

import { useLocale, useTranslations } from 'next-intl';
import { type ComponentProps, type FormEvent, type ReactNode, useId, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { Tick } from '@/components/fields';
import { ThreadsIcon, TikTokIcon, WebsiteIcon } from '@/components/icons';
import { leaveWindow } from '@/components/windowMotion';
import type { Country } from '@/features/shops/countries';
import { ShopCard } from '@/features/shops/ShopCard';
import { type Extra, LONGEST, NEW_SHOP, problemsOf, readAccount, type Shop, type ShopProblems, showShop, tidyShop } from '@/features/shops/shopList';
import styles from './ShopForm.module.css';

/** The order of the fields, to go to the first one that needs something. */
const CHECKED = ['instagram', 'tiktok', 'website', 'name', 'country', 'noteEn', 'noteVi'] as const;
type Checked = (typeof CHECKED)[number];

interface ShopFormProps {
  /** Null for a new one. */
  shop: Shop | null;
  /** A shop can only be there once. */
  others: Shop[];
  countries: Record<Country, string>;
  onDone: (shop: Shop) => void;
  onClose: () => void;
}

/** Everything about one shop, next to the card it makes. */
export function ShopForm({ shop, others, countries, onDone, onClose }: ShopFormProps) {
  const t = useTranslations('review');
  const locale = useLocale();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState(shop ?? NEW_SHOP);
  /** The account in the preview. Instagram is only asked once the name is finished. */
  const [account, setAccount] = useState(shop?.instagram ?? '');
  const [problems, setProblems] = useState<ShopProblems>({});

  const change = (part: Partial<Shop>, field?: Checked) => {
    setDraft({ ...draft, ...part });
    if (field && problems[field]) setProblems({ ...problems, [field]: undefined });
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const wrong = problemsOf(draft, others);
    setProblems(wrong);
    const first = CHECKED.find((field) => wrong[field]);
    if (first) {
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    onDone(tidyShop(draft));
    leaveWindow(dialog.current);
  };

  /** What a field needs to be named, found and told about its problem. */
  const field = (name: Checked | 'cityEn' | 'cityVi') => {
    const problem = name in problems ? problems[name as Checked] : undefined;
    return { id: `${id}${name}`, name, 'aria-invalid': problem ? true : undefined, 'aria-describedby': problem ? `${id}${name}-problem` : undefined } as const;
  };
  const labelled = (name: Checked | 'cityEn' | 'cityVi', label: string, control: ReactNode) => {
    const problem = name in problems ? problems[name as Checked] : undefined;
    return (
      <div className={styles.field}>
        <label htmlFor={`${id}${name}`}>{label}</label>
        {control}
        {problem && (
          <p id={`${id}${name}-problem`} className={styles.problem}>
            {t(problem === 'account' ? `shopProblem.${name as 'instagram' | 'tiktok' | 'website'}` : `shopProblem.${problem}`)}
          </p>
        )}
      </div>
    );
  };
  const extra = (name: Extra, icon: ReactNode, label: string) => (
    <Tick checked={draft.on.includes(name)} onChange={(on) => change({ on: on ? [...draft.on, name] : draft.on.filter((other) => other !== name) }, name === 'threads' ? undefined : name)}>
      <span className={styles.extra}>
        {icon}
        {label}
      </span>
    </Tick>
  );
  const typed: ComponentProps<'input'> = { autoComplete: 'off', autoCapitalize: 'none', spellCheck: false };

  const preview = showShop({ ...tidyShop(draft), instagram: account, name: draft.name.trim() || t('shopName') }, locale, countries);

  return (
    <Dialog ref={dialog} title={t(shop ? 'editShop' : 'addShop')} stays onClose={onClose} className={styles.window}>
      <form ref={form} className={styles.form} onSubmit={onSubmit} noValidate>
        <div className={styles.fields}>
          {labelled(
            'instagram',
            t('shopInstagram'),
            <input
              {...typed}
              {...field('instagram')}
              placeholder="@"
              value={draft.instagram}
              autoFocus
              onChange={(event) => change({ instagram: event.target.value }, 'instagram')}
              onBlur={() => setAccount(readAccount(draft.instagram, 'instagram') ?? '')}
            />,
          )}
          <fieldset className={styles.extras}>
            <legend>{t('shopExtras')}</legend>
            {extra('tiktok', <TikTokIcon />, 'TikTok')}
            {/* Only empty when it was just turned on, and then it is what comes next. */}
            {draft.on.includes('tiktok') &&
              labelled('tiktok', t('shopTiktok'), <input {...typed} {...field('tiktok')} placeholder="@" autoFocus={!draft.tiktok} value={draft.tiktok} onChange={(event) => change({ tiktok: event.target.value }, 'tiktok')} />)}
            {extra('threads', <ThreadsIcon />, t('shopThreads'))}
            {extra('website', <WebsiteIcon />, 'Website')}
            {draft.on.includes('website') &&
              labelled('website', t('shopWebsite'), <input {...typed} {...field('website')} inputMode="url" placeholder="https://" maxLength={LONGEST.website} autoFocus={!draft.website} value={draft.website} onChange={(event) => change({ website: event.target.value }, 'website')} />)}
          </fieldset>
          {labelled('name', t('shopName'), <input {...field('name')} autoComplete="off" maxLength={LONGEST.name} value={draft.name} onChange={(event) => change({ name: event.target.value }, 'name')} />)}
          {labelled(
            'country',
            t('shopCountry'),
            <select {...field('country')} value={draft.country} onChange={(event) => change({ country: event.target.value as Country }, 'country')}>
              <option value="" disabled>
                {t('chooseCountry')}
              </option>
              {Object.entries(countries).map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>,
          )}
          <div className={styles.pair}>
            {labelled('cityEn', t('shopCityEn'), <input {...field('cityEn')} autoComplete="off" maxLength={LONGEST.city} value={draft.city.en} onChange={(event) => change({ city: { ...draft.city, en: event.target.value } })} />)}
            {labelled('cityVi', t('shopCityVi'), <input {...field('cityVi')} autoComplete="off" maxLength={LONGEST.city} value={draft.city.vi} onChange={(event) => change({ city: { ...draft.city, vi: event.target.value } })} />)}
          </div>
          <p className={styles.hint}>{t('shopCityHint')}</p>
          {labelled('noteEn', t('shopNoteEn'), <textarea {...field('noteEn')} rows={2} maxLength={LONGEST.note} value={draft.note.en} onChange={(event) => change({ note: { ...draft.note, en: event.target.value } }, 'noteEn')} />)}
          {labelled('noteVi', t('shopNoteVi'), <textarea {...field('noteVi')} rows={2} maxLength={LONGEST.note} value={draft.note.vi} onChange={(event) => change({ note: { ...draft.note, vi: event.target.value } }, 'noteVi')} />)}
        </div>

        <div className={styles.preview}>
          <ShopCard shop={preview} />
          <p className={styles.hint}>{t('shopPreviewHint')}</p>
        </div>

        <div className={styles.send}>
          <Button type="submit" look="solid">
            {t(shop ? 'saveShop' : 'addShop')}
          </Button>
          <Button look="plain" onClick={() => leaveWindow(dialog.current)}>
            {t('cancel')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
