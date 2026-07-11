import { z } from 'zod';

export const CreateSimulationScenarioSchema = z.object({
  name: z.string().min(2).max(200),
  selectedInitiativeIds: z.array(z.string()).min(1).max(20),
  timeHorizonMonths: z.number().int().min(3).max(60).optional(),
});

export const PreviewSimulationSchema = z.object({
  selectedInitiativeIds: z.array(z.string()).min(1).max(20),
});
