import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/engagement/empty-state';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export type ReviewInboxItem = {
  taskId: string;
  artifactType: string;
  engagementName: string;
  status: string;
  createdAt: string;
};

export function ReviewInbox({ items }: { items: ReviewInboxItem[] }) {
  if (items.length === 0) {
    return <EmptyState message="No pending reviews — you're all caught up" />;
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Artifact</TableHead>
            <TableHead>Engagement</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Created</TableHead>
            <TableHead className="w-24" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.taskId}>
              <TableCell>
                <Badge variant="outline">{item.artifactType.replaceAll('_', ' ')}</Badge>
              </TableCell>
              <TableCell className="font-medium">{item.engagementName}</TableCell>
              <TableCell>
                <Badge variant={item.status === 'PENDING' ? 'secondary' : 'default'}>{item.status}</Badge>
              </TableCell>
              <TableCell className="text-sm text-muted-foreground">
                {new Date(item.createdAt).toLocaleDateString()}
              </TableCell>
              <TableCell>
                <Button asChild size="sm" variant="outline">
                  <Link href={`/reviews/${item.taskId}`}>Review</Link>
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
