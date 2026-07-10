import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { EmptyState } from '@/components/engagement/empty-state';

import type { Stakeholder } from '../domain/types';

const STATUS_PROGRESS: Record<Stakeholder['status'], number> = {
  INVITED: 0,
  ASSESSMENT_IN_PROGRESS: 50,
  ASSESSMENT_SUBMITTED: 100,
  ACTIVE: 100,
};

export function StakeholderMap({ stakeholders }: { stakeholders: Stakeholder[] }) {
  if (stakeholders.length === 0) {
    return <EmptyState message="No stakeholders added yet" />;
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Persona</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="w-48">Assessment progress</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {stakeholders.map((s) => (
            <TableRow key={s.id}>
              <TableCell className="font-medium">{s.name}</TableCell>
              <TableCell>
                <Badge variant="outline">{s.persona.replaceAll('_', ' ')}</Badge>
              </TableCell>
              <TableCell className="text-muted-foreground">{s.email}</TableCell>
              <TableCell>
                <Badge variant={s.status === 'ASSESSMENT_SUBMITTED' ? 'default' : 'secondary'}>
                  {s.status.replaceAll('_', ' ')}
                </Badge>
              </TableCell>
              <TableCell>
                <Progress value={STATUS_PROGRESS[s.status]} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
