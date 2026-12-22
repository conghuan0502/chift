'use client';

import { StitchArt, type StitchArtProps } from './StitchArt';
import type { ChartSpec } from './types';
import { useChart } from './useChart';

interface ChartPreviewProps {
  spec: ChartSpec;
  color: string;
  className?: string;
  /** In the middle of its container instead of at the left. */
  centered?: boolean;
  reveal?: StitchArtProps['reveal'];
}

/** A chart on its own, scaled to fit its container. */
export function ChartPreview({ spec, color, className, centered, reveal }: ChartPreviewProps) {
  const chart = useChart(spec);
  if (!chart) return <span className={className} />;
  const { cols, rows } = chart.grid;
  return (
    <svg className={className} viewBox={`-0.3 -0.3 ${cols + 0.6} ${rows + 0.6}`} preserveAspectRatio={centered ? 'xMidYMid' : 'xMinYMid'} aria-hidden>
      <StitchArt chart={chart} color={color} reveal={reveal} />
    </svg>
  );
}
