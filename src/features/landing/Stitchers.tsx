'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Needle } from '@/features/guide/Needle';
import { Cloth } from './Cloth';
import { PostFrame } from './PostFrame';
import { embedOf, type SocialPost } from './posts';
import styles from './Stitchers.module.css';
import { useStitchersMotion } from './useStitchersMotion';

/** Time between asking for one post and the next. */
const NEXT_POST_MS = 120;

/** What other people stitch: their own posts, tied one by one to a thread that slides by as the page is scrolled. */
export function Stitchers({ posts }: { posts: SocialPost[] }) {
  const t = useTranslations('stitchers');
  const root = useRef<HTMLElement>(null);
  /** The posts come from other sites, so nothing is asked of those until the section is close. Then one after the other, or the page stands still for a moment. */
  const [asked, setAsked] = useState(0);
  useStitchersMotion(root);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setAsked(1);
        observer.disconnect();
      },
      { rootMargin: '200%' },
    );
    observer.observe(root.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!asked || asked >= posts.length) return;
    const timer = window.setTimeout(() => setAsked(asked + 1), NEXT_POST_MS);
    return () => window.clearTimeout(timer);
  }, [asked, posts.length]);

  return (
    <section ref={root} id="stitchers" className={styles.section} aria-labelledby="stitchers-title">
      <div data-stage className={styles.stage}>
        <div data-line className={styles.line}>
          <svg className={styles.thread} fill="none" strokeLinecap="round" aria-hidden>
            <path data-thread />
            <g data-needle visibility="hidden">
              {/* Laid flat, with its eye where the thread ends. */}
              <g transform="translate(74 0) rotate(-90) scale(15)">
                <Needle />
              </g>
            </g>
          </svg>
          <div className={styles.top}>
            <h2 data-title id="stitchers-title">{t('title')}</h2>
            <p data-rise>{t('lead')}</p>
          </div>
          <ul className={styles.posts}>
            {posts.map((post, i) => (
              <Post key={post.url} post={post} load={i < asked} />
            ))}
          </ul>
        </div>
      </div>
      <Cloth />
    </section>
  );
}


function Post({ post, load }: { post: SocialPost; load: boolean }) {
  const t = useTranslations('stitchers');
  const { platform, profile } = embedOf(post);
  const account = `@${post.account}`;

  return (
    <li data-post className={styles.post}>
      <div data-sway className={styles.sway}>
        <div data-hang className={styles.hang}>
          <PostFrame post={post} load={load} />
          <span className={styles.hole} aria-hidden />
        </div>
      </div>
      <div data-caption className={styles.caption}>
        <a href={profile} target="_blank" rel="noopener noreferrer">
          <span className={`${styles.account} sewn`}>{account}</span>
          <span className="visually-hidden"> {t('on', { platform })}</span>
        </a>
      </div>
    </li>
  );
}
