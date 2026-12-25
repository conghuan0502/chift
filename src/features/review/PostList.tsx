'use client';

import { useTranslations } from 'next-intl';
import { type FormEvent, startTransition, useEffect, useId, useRef, useState, useTransition } from 'react';
import { findPost, savePosts } from '@/app/[locale]/review/actions';
import { Button, IconButton } from '@/components/Button';
import { BackIcon, ForwardIcon, PencilIcon, RemoveIcon } from '@/components/icons';
import { say } from '@/components/Notice';
import { PostFrame } from '@/features/landing/PostFrame';
import { embedOf, MOST_POSTS, type PostProblem, problemsOf, readLink, type SocialPost, tidyAccount } from '@/features/landing/posts';
import { Link } from '@/i18n/navigation';
import styles from './PostList.module.css';

/** The posts on the landing page. Every change is saved at once, and can be taken back. */
export function PostList({ saved }: { saved: SocialPost[] }) {
  const t = useTranslations('review');
  const common = useTranslations('common');
  const [posts, setPosts] = useState(saved);
  /** What the site has, to go back to when saving fails. */
  const kept = useRef(saved);
  const [changing, setChanging] = useState<string | null>(null);

  const save = (next: SocialPost[], said: string, before?: SocialPost[]) => {
    setPosts(next);
    startTransition(async () => {
      if (!(await savePosts(next).catch(() => false))) {
        setPosts(kept.current);
        say({ text: t('failed') });
        return;
      }
      kept.current = next;
      say({ text: said, action: before && { label: common('undo'), onAct: () => save(before, t('undone')) } });
    });
  };

  const move = (from: number, to: number) => {
    const next = [...posts];
    next.splice(to, 0, ...next.splice(from, 1));
    save(next, t('moved', { place: to + 1, count: next.length }), posts);
  };

  return (
    <>
      <div className={styles.top}>
        {posts.length < MOST_POSTS ? (
          <LinkForm others={posts} submit={t('add')} onDone={(post) => save([...posts, post], t('added'), posts)} />
        ) : (
          <p>{t('postsFull', { count: MOST_POSTS })}</p>
        )}
        {posts.length > 0 && <Link href="/#stitchers">{t('seePosts')}</Link>}
      </div>

      {!posts.length && <p className={styles.none}>{t('postsNone')}</p>}
      <ol className={styles.posts}>
        {posts.map((post, i) => {
          const { platform } = embedOf(post);
          const others = posts.filter((other) => other !== post);
          return (
            <li key={post.url}>
              <Preview post={post} />
              <p className={styles.name}>
                <a href={post.url} target="_blank" rel="noopener noreferrer">
                  @{post.account}
                </a>{' '}
                {platform}
              </p>
              {changing === post.url ? (
                <LinkForm
                  others={others}
                  submit={t('change')}
                  focus
                  onDone={(other) => {
                    setChanging(null);
                    save(posts.with(i, other), t('changed'), posts);
                  }}
                  onCancel={() => setChanging(null)}
                />
              ) : (
                <div className={styles.actions} role="group" aria-label={`@${post.account}`}>
                  {/* Not disabled at the ends, or a post that gets there takes the focus of the keyboard away. */}
                  <IconButton label={t('earlier')} aria-disabled={!i || undefined} onClick={() => i && move(i, i - 1)}>
                    <BackIcon />
                  </IconButton>
                  <IconButton label={t('later')} aria-disabled={i === others.length || undefined} onClick={() => i < others.length && move(i, i + 1)}>
                    <ForwardIcon />
                  </IconButton>
                  <IconButton label={t('changeLink')} onClick={() => setChanging(post.url)}>
                    <PencilIcon />
                  </IconButton>
                  <IconButton label={t('removePost')} onClick={() => save(others, t('postRemoved'), posts)}>
                    <RemoveIcon />
                  </IconButton>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}

/** The post as people see it. Asked for once it is close to the screen. */
function Preview({ post }: { post: SocialPost }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: '50%' });
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={box} className={styles.preview}>
      <PostFrame post={post} load={near} />
    </div>
  );
}

interface LinkFormProps {
  /** A post can only be there once. */
  others: SocialPost[];
  submit: string;
  focus?: boolean;
  onDone: (post: SocialPost) => void;
  onCancel?: () => void;
}

/** Takes a link as it is copied from an app. Asks for the account only when the link does not say it. */
function LinkForm({ others, submit, focus, onDone, onCancel }: LinkFormProps) {
  const t = useTranslations('review');
  const common = useTranslations('common');
  const id = useId();
  const [link, setLink] = useState('');
  const [account, setAccount] = useState('');
  const [problem, setProblem] = useState<PostProblem | null>(null);
  const [looking, startLooking] = useTransition();
  const linkField = useRef<HTMLInputElement>(null);
  const accountField = useRef<HTMLInputElement>(null);

  const read = readLink(link);
  const nameless = read !== null && 'url' in read && !read.account;

  const finish = (address: string) => {
    const found = readLink(address);
    const post = found && 'url' in found ? { url: found.url, account: found.account ?? tidyAccount(account) } : { url: '', account: '' };
    const wrong = problemsOf([...others, post]).at(-1)!;
    setProblem(wrong);
    if (wrong) {
      (wrong === 'account' ? accountField : linkField).current?.focus();
      return;
    }
    setLink('');
    setAccount('');
    onDone(post);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (looking) return;
    if (!read || 'url' in read) return finish(link);
    startLooking(async () => finish((await findPost(link).catch(() => null)) ?? ''));
  };

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      <div className={styles.field}>
        <label htmlFor={`${id}link`}>{t('link')}</label>
        <input
          ref={linkField}
          id={`${id}link`}
          value={link}
          autoFocus={focus}
          inputMode="url"
          autoComplete="off"
          spellCheck={false}
          placeholder="https://"
          aria-invalid={problem === 'link' || problem === 'twice' || undefined}
          aria-describedby={`${id}problem`}
          onChange={(event) => {
            setLink(event.target.value);
            setProblem(null);
          }}
        />
      </div>
      {nameless && (
        <div className={styles.field}>
          <label htmlFor={`${id}account`}>{t('account')}</label>
          <input
            ref={accountField}
            id={`${id}account`}
            value={account}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="@"
            aria-invalid={problem === 'account' || undefined}
            aria-describedby={`${id}problem`}
            onChange={(event) => {
              setAccount(event.target.value);
              setProblem(null);
            }}
          />
        </div>
      )}
      <div className={styles.send}>
        <Button type="submit" look="solid" busy={looking}>
          {submit}
        </Button>
        {onCancel && (
          <Button look="plain" onClick={onCancel}>
            {t('cancel')}
          </Button>
        )}
      </div>
      <p id={`${id}problem`} role="status" data-problem={problem || undefined}>
        {problem ? t(`problem.${problem}`) : nameless ? t('accountWhy') : ''}
      </p>
    </form>
  );
}
