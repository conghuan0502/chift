'use client';

import { useEffect, useRef, useState } from 'react';

export interface Thanks {
  count: number;
  /** This device already said thanks. */
  thanked: boolean;
}

async function ask(method: 'GET' | 'POST'): Promise<Thanks> {
  const response = await fetch('/api/thanks', { method });
  if (!response.ok) throw new Error(`Thanks: ${response.status}`);
  return (await response.json()) as Thanks;
}

/** How many people said thanks, and a way to join them. */
export function useThanks() {
  const [thanks, setThanks] = useState<Thanks | null>(null);
  const [failed, setFailed] = useState(false);
  const sending = useRef(false);

  useEffect(() => {
    let current = true;
    // Without a count the button still works, so nothing is said about it.
    ask('GET').then(
      (next) => current && !sending.current && setThanks((known) => known ?? next),
      () => {},
    );
    return () => {
      current = false;
    };
  }, []);

  const send = async () => {
    if (sending.current || thanks?.thanked) return false;
    sending.current = true;
    setFailed(false);
    try {
      setThanks(await ask('POST'));
      return true;
    } catch {
      setFailed(true);
      return false;
    } finally {
      sending.current = false;
    }
  };

  return { thanks, failed, send };
}
