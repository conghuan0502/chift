'use client';

import { useTranslations } from 'next-intl';
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import styles from './PostFrame.module.css';
import { embedOf, heightOf, isRefused, type SocialPost } from './posts';
import { Waiting } from './PostWaiting';

interface PostFrameProps {
  post: SocialPost;
  /** Nothing is asked of the platform before this is true. */
  load: boolean;
}

/** A post from another site in its own proportions, as tall as --high says. */
export function PostFrame({ post, load }: PostFrameProps) {
  const t = useTranslations('stitchers');
  const frame = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [refused, setRefused] = useState(false);
  const [height, setHeight] = useState<number>();
  const { platform, src } = embedOf(post);

  useEffect(() => {
    let timer: number | undefined;
    const onMessage = ({ source, data }: MessageEvent) => {
      if (!source || source !== frame.current?.contentWindow) return;
      if (platform === 'TikTok') {
        if (isRefused(data)) setRefused(true);
        return;
      }
      const told = heightOf(data);
      if (!told) return;
      // They tell it a few times while they are still filling up. Only the last one counts.
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setHeight(told), 300);
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('message', onMessage);
    };
  }, [platform]);

  return (
    <div
      className={styles.frame}
      data-platform={platform}
      data-loaded={(loaded && !refused) || undefined}
      data-refused={refused || undefined}
      style={height ? ({ '--told': `${height}px` } as CSSProperties) : undefined}
    >
      {load && !refused && (
        <iframe
          ref={frame}
          src={src}
          title={t('frame', { account: `@${post.account}`, platform })}
          allow="encrypted-media; fullscreen; picture-in-picture"
          scrolling="no"
          referrerPolicy="strict-origin-when-cross-origin"
          onLoad={() => setLoaded(true)}
        />
      )}
      <Waiting platform={platform} href={post.url} label={t('open', { platform })} busy={!refused} />
    </div>
  );
}
