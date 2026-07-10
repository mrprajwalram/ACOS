import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export type TemplateSummary = {
  id: string;
  name: string;
  version: string;
  industry: string | null;
  status: string;
  dimensionQuestionCounts: { dimensionName: string; questionCount: number }[];
};

export function TemplateManager({ templates }: { templates: TemplateSummary[] }) {
  return (
    <div className="space-y-6">
      {templates.map((template) => (
        <div key={template.id} className="rounded-lg border p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold">{template.name}</h3>
              <p className="text-sm text-muted-foreground">
                {template.industry ?? 'Generic'} · v{template.version}
              </p>
            </div>
            <Badge variant={template.status === 'ACTIVE' ? 'default' : 'secondary'}>{template.status}</Badge>
          </div>
          <Table className="mt-4">
            <TableHeader>
              <TableRow>
                <TableHead>Dimension</TableHead>
                <TableHead>Questions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {template.dimensionQuestionCounts.map((row) => (
                <TableRow key={row.dimensionName}>
                  <TableCell>{row.dimensionName}</TableCell>
                  <TableCell>{row.questionCount}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ))}
    </div>
  );
}
