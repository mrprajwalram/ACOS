export type ReviewStatus = 'PENDING' | 'IN_REVIEW' | 'APPROVED' | 'REJECTED' | 'NEEDS_REVISION' | 'REVISED';

export type ReviewTask = {
  id: string;
  engagementId: string;
  tenantId: string;
  artifactId: string;
  reviewerId: string;
  status: ReviewStatus;
  comments: string | null;
  requiredEditsJson: string[];
  approvedSectionsJson: string[];
  approvedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type ReviewDecision = 'APPROVED' | 'REJECTED' | 'NEEDS_REVISION';

export type ReviewTaskWithArtifact = ReviewTask & {
  artifact: {
    id: string;
    artifactType: string;
    narrativeMarkdown: string | null;
    outputJson: Record<string, unknown>;
    evidenceRefsJson: string[];
    assumptionsJson: string[];
    confidenceScore: number;
    status: string;
  };
};
