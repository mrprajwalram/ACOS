import { serve } from 'inngest/next';

import { inngest } from '@/lib/workflow/inngest';
import * as workflows from '@/workflows';

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: Object.values(workflows),
  ...(process.env.INNGEST_SIGNING_KEY ? { signingKey: process.env.INNGEST_SIGNING_KEY } : {}),
});
