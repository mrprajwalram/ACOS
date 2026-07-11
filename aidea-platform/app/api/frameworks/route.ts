import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import { getFrameworks } from '@/modules/knowledge-repository/service/content-service';

export async function GET() {
  try {
    await checkApiAuth('read', 'frameworkResult');
    const frameworks = await getFrameworks('ACTIVE');
    return apiSuccess({ frameworks });
  } catch (err) {
    return handleApiError(err);
  }
}
