import benchmarkPack from '@/data/seed/benchmark-pack.json';

import type { BenchmarkEntry } from '../domain/types';

type BenchmarkPercentiles = { p25: number; p50: number; p75: number; p90: number };

type BenchmarkPackEntry = {
  id: string;
  industry: string;
  version: string;
  benchmarks: Record<string, BenchmarkPercentiles>;
  createdAt: string;
};

const PACK = benchmarkPack as BenchmarkPackEntry[];

/**
 * NOTE (documented assumption): the seeded benchmark pack (`data/seed/benchmark-pack.json`,
 * frozen per Phase 1) is keyed by industry only — it has no `segment` dimension. `segment`
 * is accepted for forward API compatibility but is not currently used to filter; every
 * benchmark entry returned represents the whole industry cohort.
 */
export function getBenchmark(industry: string, segment?: string): BenchmarkEntry | null {
  const entry = PACK.find((b) => b.industry === industry);
  if (!entry) return null;

  const overall = entry.benchmarks.overallMaturityScore;
  if (!overall) return null;

  return {
    industry: entry.industry,
    segment: segment ?? 'ALL',
    medianScore: overall.p50,
    p25Score: overall.p25,
    p75Score: overall.p75,
    sampleSize: 0,
    dataNote: `Derived from AIDEA benchmark pack v${entry.version} (industry cohort, all segments).`,
  };
}

/**
 * Returns the benchmark percentiles for a single Product 4.0 dimension, when available.
 * Used to enrich dimension-level narratives; returns null if the dimension has no benchmark.
 */
export function getDimensionBenchmark(
  industry: string,
  dimensionId: string,
): BenchmarkPercentiles | null {
  const entry = PACK.find((b) => b.industry === industry);
  return entry?.benchmarks[dimensionId] ?? null;
}

export function getBenchmarkNarrative(score: number, benchmark: BenchmarkEntry): string {
  if (score >= benchmark.p75Score) return `above the 75th percentile for ${benchmark.industry}`;
  if (score >= benchmark.medianScore) return `above median for ${benchmark.industry}`;
  if (score >= benchmark.p25Score) return `below median for ${benchmark.industry}`;
  return `below the 25th percentile for ${benchmark.industry}`;
}
