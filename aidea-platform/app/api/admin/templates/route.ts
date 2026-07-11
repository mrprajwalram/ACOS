import { checkApiAuth } from '@/lib/auth/with-auth';
import { apiSuccess, handleApiError } from '@/lib/utils/api-response';
import {
  getAllAssessmentTemplates,
  getAllCalculatorTemplates,
  getFrameworks,
} from '@/modules/knowledge-repository/service/content-service';

export async function GET() {
  try {
    await checkApiAuth('read', 'knowledgeContent');
    const [assessmentTemplates, calculatorTemplates, frameworks] = await Promise.all([
      getAllAssessmentTemplates(),
      getAllCalculatorTemplates(),
      getFrameworks('ACTIVE'),
    ]);
    return apiSuccess({ assessmentTemplates, calculatorTemplates, frameworks });
  } catch (err) {
    return handleApiError(err);
  }
}
