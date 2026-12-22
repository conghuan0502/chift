'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Accepts a file dropped anywhere on the page. Returns true while one is held over it.
 * Covering the whole window also stops a near miss from replacing the page with the file.
 */
export function useFileDrop(onFile: (file: File) => void) {
  const [over, setOver] = useState(false);
  const latest = useRef(onFile);
  useEffect(() => {
    latest.current = onFile;
  });

  useEffect(() => {
    // Every element the pointer crosses reports an enter and a leave, so they are counted.
    let depth = 0;
    const hasFile = (event: DragEvent) => event.dataTransfer?.types.includes('Files') ?? false;
    const isBusy = () => document.querySelector('dialog[open]') !== null;
    const stop = () => {
      depth = 0;
      setOver(false);
    };
    const onEnter = (event: DragEvent) => {
      if (!hasFile(event)) return;
      depth += 1;
      if (!isBusy()) setOver(true);
    };
    const onLeave = (event: DragEvent) => {
      if (!hasFile(event)) return;
      depth -= 1;
      if (depth <= 0) stop();
    };
    const onOver = (event: DragEvent) => {
      if (!hasFile(event) || !event.dataTransfer) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = isBusy() ? 'none' : 'copy';
    };
    const onDrop = (event: DragEvent) => {
      if (!hasFile(event)) return;
      event.preventDefault();
      stop();
      const file = event.dataTransfer?.files[0];
      if (file && !isBusy()) latest.current(file);
    };
    window.addEventListener('dragenter', onEnter);
    window.addEventListener('dragleave', onLeave);
    window.addEventListener('dragover', onOver);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragenter', onEnter);
      window.removeEventListener('dragleave', onLeave);
      window.removeEventListener('dragover', onOver);
      window.removeEventListener('drop', onDrop);
    };
  }, []);

  return over;
}
