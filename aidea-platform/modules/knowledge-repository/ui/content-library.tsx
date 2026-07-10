import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import type { FrameworkDefinition, MaturityBand, MaturityDimension } from '../domain/types';

export type ContentLibraryData = {
  dimensions: MaturityDimension[];
  maturityBands: MaturityBand[];
  frameworks: FrameworkDefinition[];
  useCaseTemplateCount: number;
  calculatorTemplateCount: number;
};

/**
 * Read-only view of all seeded knowledge content, grouped by type.
 * PLATFORM_ADMIN can review versions here; re-seed triggers remain a CLI/ops action
 * (`npm run db:seed`) rather than a UI-triggered mutation, to avoid accidental
 * overwrites of curated content in production.
 */
export function ContentLibrary({ data }: { data: ContentLibraryData }) {
  return (
    <Tabs defaultValue="dimensions" className="space-y-4">
      <TabsList>
        <TabsTrigger value="dimensions">Dimensions ({data.dimensions.length})</TabsTrigger>
        <TabsTrigger value="bands">Maturity Bands ({data.maturityBands.length})</TabsTrigger>
        <TabsTrigger value="frameworks">Frameworks ({data.frameworks.length})</TabsTrigger>
        <TabsTrigger value="other">Use Cases &amp; Calculators</TabsTrigger>
      </TabsList>

      <TabsContent value="dimensions">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Weight</TableHead>
              <TableHead>Order</TableHead>
              <TableHead>Description</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.dimensions.map((dim) => (
              <TableRow key={dim.id}>
                <TableCell className="font-medium">{dim.name}</TableCell>
                <TableCell>{(dim.weight * 100).toFixed(0)}%</TableCell>
                <TableCell>{dim.displayOrder}</TableCell>
                <TableCell className="max-w-md truncate text-muted-foreground">{dim.description}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TabsContent>

      <TabsContent value="bands">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Band</TableHead>
              <TableHead>Range</TableHead>
              <TableHead>Version</TableHead>
              <TableHead>Description</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.maturityBands.map((band) => (
              <TableRow key={band.id}>
                <TableCell className="font-medium">{band.name}</TableCell>
                <TableCell>
                  {band.minScore}–{band.maxScore}
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{band.version}</Badge>
                </TableCell>
                <TableCell className="max-w-md truncate text-muted-foreground">{band.description}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TabsContent>

      <TabsContent value="frameworks">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Axes</TableHead>
              <TableHead>Quadrants</TableHead>
              <TableHead>Version</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.frameworks.map((fw) => (
              <TableRow key={fw.id}>
                <TableCell className="font-medium">{fw.name}</TableCell>
                <TableCell className="text-muted-foreground">
                  {fw.xAxisName} × {fw.yAxisName}
                </TableCell>
                <TableCell>{fw.quadrantRules.length}</TableCell>
                <TableCell>
                  <Badge variant="outline">{fw.version}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TabsContent>

      <TabsContent value="other">
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-lg border p-4">
            <p className="text-sm text-muted-foreground">Use Case Templates</p>
            <p className="text-2xl font-bold">{data.useCaseTemplateCount}</p>
          </div>
          <div className="rounded-lg border p-4">
            <p className="text-sm text-muted-foreground">Calculator Templates</p>
            <p className="text-2xl font-bold">{data.calculatorTemplateCount}</p>
          </div>
        </div>
      </TabsContent>
    </Tabs>
  );
}
