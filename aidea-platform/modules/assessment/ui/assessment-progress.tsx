import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { EmptyState } from '@/components/engagement/empty-state';

export type AssessmentProgressRow = {
  stakeholderId: string;
  name: string;
  persona: string;
  status: string;
  lastActivity: Date | string | null;
};

export function AssessmentProgress({ rows }: { rows: AssessmentProgressRow[] }) {
  if (rows.length === 0) {
    return <EmptyState message="No stakeholders assigned to this assessment yet" />;
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Stakeholder</TableHead>
            <TableHead>Persona</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Last activity</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row) => (
            <TableRow key={row.stakeholderId}>
              <TableCell className="font-medium">{row.name}</TableCell>
              <TableCell>
                <Badge variant="outline">{row.persona.replaceAll('_', ' ')}</Badge>
              </TableCell>
              <TableCell>
                <Badge variant={row.status === 'ASSESSMENT_SUBMITTED' ? 'default' : 'secondary'}>
                  {row.status.replaceAll('_', ' ')}
                </Badge>
              </TableCell>
              <TableCell className="text-muted-foreground">
                {row.lastActivity ? new Date(row.lastActivity).toLocaleString() : '—'}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
