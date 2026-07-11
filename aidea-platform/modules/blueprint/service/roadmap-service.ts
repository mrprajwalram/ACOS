import { roadmapItemRepository } from '../repository/roadmap-item-repository';
import type { Horizon, RoadmapItem } from '../domain/types';

export class RoadmapItemNotFoundError extends Error {
  readonly code = 'NOT_FOUND';
  constructor(itemId: string) {
    super(`Roadmap item not found: ${itemId}`);
    this.name = 'RoadmapItemNotFoundError';
  }
}

export const roadmapService = {
  async getRoadmapForEngagement(engagementId: string, tenantId: string): Promise<RoadmapItem[]> {
    return roadmapItemRepository.getRoadmapItemsForEngagement(engagementId, tenantId);
  },

  /**
   * Consultant can adjust blueprint phases. No dedicated `AuditAction` exists for this
   * UI-only reordering action (the closed audit-action list has no entry for it), so this
   * is intentionally left unaudited rather than inventing a new action.
   */
  async moveItemToHorizon(itemId: string, tenantId: string, horizon: Horizon): Promise<RoadmapItem> {
    const updated = await roadmapItemRepository.updateRoadmapItemHorizon(itemId, tenantId, horizon);
    if (!updated) throw new RoadmapItemNotFoundError(itemId);
    return updated;
  },
};
