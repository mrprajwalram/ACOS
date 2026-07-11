export type Hotspot = {
  name: string;
  valueLeakage: string;
  severity: 'low' | 'medium' | 'high';
};

export type Whitespace = {
  name: string;
  growthAngle: string;
  strategicRelevance: 'low' | 'medium' | 'high';
};

export type HeatmapPoint = {
  area: string;
  pain: number;
  futureValue: number;
};

export type HotspotsAnalysis = {
  hotspots: Hotspot[];
  whitespaces: Whitespace[];
  heatmap: HeatmapPoint[];
  assumptions: string[];
  artifactId: string;
  artifactStatus: 'GENERATED' | 'NEEDS_MORE_EVIDENCE' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'SUPERSEDED';
  generatedAt: Date;
};
