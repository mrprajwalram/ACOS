'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const INDUSTRIES = [
  'ENTERPRISE_SOFTWARE',
  'SAAS',
  'PROFESSIONAL_SERVICES',
  'PE_PORTFOLIO',
  'GCC',
  'FINANCIAL_SERVICES',
  'HEALTHCARE',
  'RETAIL',
  'MANUFACTURING',
  'OTHER',
] as const;

const PERSONAS = [
  'CEO', 'CTO', 'CIO', 'CPO', 'COO', 'CFO', 'CISO',
  'VP_ENGINEERING', 'HEAD_SUPPORT', 'HEAD_CS', 'TRANSFORMATION_OFFICE', 'OTHER',
] as const;

type ExistingClient = { id: string; name: string; industry: string };

type StakeholderDraft = { name: string; email: string; persona: string };

type IntakeResult = {
  engagement_brief: string;
  company_archetype: string;
  objectives: string[];
  stakeholder_map: { name: string; role: string; persona: string }[];
  initial_assumptions: string[];
  recommended_assessment_pack: string;
};

export function EngagementWizard({
  clients,
  currentUserId,
}: {
  clients: ExistingClient[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState<'client' | 'details' | 'intake' | 'stakeholders'>('client');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [clientMode, setClientMode] = useState<'existing' | 'new'>(clients.length > 0 ? 'existing' : 'new');
  const [clientId, setClientId] = useState(clients[0]?.id ?? '');
  const [newClient, setNewClient] = useState({ name: '', industry: 'SAAS' as string });

  const [details, setDetails] = useState({
    name: '',
    engagementType: 'FULL_ENGAGEMENT' as string,
    scope: '',
    objectives: '',
  });

  const [engagementId, setEngagementId] = useState<string | null>(null);
  const [creatingEngagement, setCreatingEngagement] = useState(false);

  const [intakeLoading, setIntakeLoading] = useState(false);
  const [intakeResult, setIntakeResult] = useState<IntakeResult | null>(null);

  const [stakeholders, setStakeholders] = useState<StakeholderDraft[]>([
    { name: '', email: '', persona: 'CTO' },
  ]);

  function addStakeholderRow() {
    setStakeholders((rows) => [...rows, { name: '', email: '', persona: 'OTHER' }]);
  }

  function updateStakeholder(index: number, patch: Partial<StakeholderDraft>) {
    setStakeholders((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function removeStakeholderRow(index: number) {
    setStakeholders((rows) => rows.filter((_, i) => i !== index));
  }

  const objectivesList = details.objectives
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const resolvedClientName = clientMode === 'new' ? newClient.name : clients.find((c) => c.id === clientId)?.name ?? '';
  const resolvedIndustry = clientMode === 'new' ? newClient.industry : clients.find((c) => c.id === clientId)?.industry ?? '';

  async function handleCreateEngagement() {
    setCreatingEngagement(true);
    setError(null);
    try {
      let resolvedClientId = clientId;

      if (clientMode === 'new') {
        const res = await fetch('/api/clients', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: newClient.name, industry: newClient.industry }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error?.message ?? 'Failed to create client');
        // API returns { data: { client_id, client } } — not { data: { id } }
        resolvedClientId = json.data?.client?.id ?? json.data?.client_id;
        if (!resolvedClientId) throw new Error('Client created but no id returned');
      }

      if (!resolvedClientId) {
        throw new Error('Select or create a client before creating the engagement');
      }

      const engagementRes = await fetch('/api/engagements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId: resolvedClientId,
          name: details.name,
          engagementType: details.engagementType,
          scope: details.scope || undefined,
          objectives: objectivesList.length ? objectivesList : ['Improve Product 4.0 maturity'],
          leadConsultantId: currentUserId,
        }),
      });
      const engagementJson = await engagementRes.json();
      if (!engagementRes.ok) throw new Error(engagementJson.error?.message ?? 'Failed to create engagement');
      // API returns { data: { engagement } }
      const newEngagementId = engagementJson.data?.engagement?.id ?? engagementJson.data?.id;
      if (!newEngagementId) throw new Error('Engagement created but no id returned');

      setEngagementId(newEngagementId);
      setStep('intake');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setCreatingEngagement(false);
    }
  }

  async function handleGetIntakeSummary() {
    if (!engagementId) return;
    setIntakeLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/agents/engagement-intake', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          engagement_id: engagementId,
          client_name: resolvedClientName,
          industry: resolvedIndustry,
          company_profile: {},
          engagement_objectives: objectivesList.join('. ') || details.scope || details.name,
          stakeholder_list: stakeholders
            .filter((s) => s.name)
            .map((s) => ({ name: s.name, role: s.persona })),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message ?? 'Failed to get intake summary');
      setIntakeResult(json.data.result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to get intake summary');
    } finally {
      setIntakeLoading(false);
    }
  }

  async function handleSubmit() {
    if (!engagementId) return;
    setSubmitting(true);
    setError(null);
    try {
      const validStakeholders = stakeholders.filter((s) => s.name && s.email);
      if (validStakeholders.length > 0) {
        const stakeholderRes = await fetch(`/api/engagements/${engagementId}/stakeholders`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            stakeholders: validStakeholders.map((s) => ({ ...s, assessmentRequired: true })),
          }),
        });
        if (!stakeholderRes.ok) {
          const j = await stakeholderRes.json();
          throw new Error(j.error?.message ?? 'Failed to add stakeholders');
        }
      }

      router.push(`/engagements/${engagementId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setSubmitting(false);
    }
  }

  return (
    <Tabs value={step} onValueChange={(v) => setStep(v as typeof step)} className="max-w-2xl space-y-6">
      <TabsList className="grid w-full grid-cols-4">
        <TabsTrigger value="client">1. Client</TabsTrigger>
        <TabsTrigger value="details">2. Engagement</TabsTrigger>
        <TabsTrigger value="intake" disabled={!engagementId}>3. AI Intake</TabsTrigger>
        <TabsTrigger value="stakeholders" disabled={!engagementId}>4. Stakeholders</TabsTrigger>
      </TabsList>

      {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}

      <TabsContent value="client" className="space-y-4">
        <div className="flex gap-2">
          <Button variant={clientMode === 'existing' ? 'default' : 'outline'} size="sm" onClick={() => setClientMode('existing')}>
            Existing client
          </Button>
          <Button variant={clientMode === 'new' ? 'default' : 'outline'} size="sm" onClick={() => setClientMode('new')}>
            New client
          </Button>
        </div>

        {clientMode === 'existing' ? (
          <div className="space-y-2">
            <Label>Client</Label>
            <Select value={clientId} onValueChange={setClientId}>
              <SelectTrigger>
                <SelectValue placeholder="Select a client" />
              </SelectTrigger>
              <SelectContent>
                {clients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name} ({c.industry})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Client name</Label>
              <Input value={newClient.name} onChange={(e) => setNewClient((c) => ({ ...c, name: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Industry</Label>
              <Select value={newClient.industry} onValueChange={(v) => setNewClient((c) => ({ ...c, industry: v }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {INDUSTRIES.map((i) => (
                    <SelectItem key={i} value={i}>
                      {i.replaceAll('_', ' ')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        <Button onClick={() => setStep('details')} disabled={clientMode === 'new' ? !newClient.name : !clientId}>
          Next
        </Button>
      </TabsContent>

      <TabsContent value="details" className="space-y-4">
        <div className="space-y-2">
          <Label>Engagement name</Label>
          <Input value={details.name} onChange={(e) => setDetails((d) => ({ ...d, name: e.target.value }))} />
        </div>
        <div className="space-y-2">
          <Label>Scope (optional)</Label>
          <Textarea value={details.scope} onChange={(e) => setDetails((d) => ({ ...d, scope: e.target.value }))} />
        </div>
        <div className="space-y-2">
          <Label>Objectives (one per line)</Label>
          <Textarea
            value={details.objectives}
            onChange={(e) => setDetails((d) => ({ ...d, objectives: e.target.value }))}
            placeholder={'Improve engineering velocity\nReduce operational cost'}
          />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setStep('client')}>
            Back
          </Button>
          <Button onClick={() => void handleCreateEngagement()} disabled={!details.name || creatingEngagement}>
            {creatingEngagement ? 'Creating…' : 'Next'}
          </Button>
        </div>
      </TabsContent>

      <TabsContent value="intake" className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Optionally generate an AI-assisted intake summary from what you've entered so far.
        </p>
        <Button variant="outline" onClick={() => void handleGetIntakeSummary()} disabled={intakeLoading}>
          {intakeLoading ? 'Generating…' : 'Generate Intake Summary'}
        </Button>

        {intakeResult ? (
          <div className="space-y-3 rounded-lg border p-4 text-sm">
            <div>
              <p className="font-medium">Engagement Brief</p>
              <p className="text-muted-foreground">{intakeResult.engagement_brief}</p>
            </div>
            <div>
              <p className="font-medium">Company Archetype</p>
              <p className="text-muted-foreground">{intakeResult.company_archetype}</p>
            </div>
            <div>
              <p className="font-medium">Objectives</p>
              <ul className="list-inside list-disc text-muted-foreground">
                {intakeResult.objectives.map((o, i) => <li key={i}>{o}</li>)}
              </ul>
            </div>
            <div>
              <p className="font-medium">Recommended Assessment Pack</p>
              <p className="text-muted-foreground">{intakeResult.recommended_assessment_pack}</p>
            </div>
          </div>
        ) : null}

        <div className="flex gap-2 pt-4">
          <Button variant="outline" onClick={() => setStep('details')}>
            Back
          </Button>
          <Button onClick={() => setStep('stakeholders')}>Next</Button>
        </div>
      </TabsContent>

      <TabsContent value="stakeholders" className="space-y-4">
        <div className="space-y-3">
          {stakeholders.map((row, index) => (
            <div key={index} className="grid grid-cols-[2fr_2fr_1.5fr_auto] items-end gap-2">
              <div className="space-y-1">
                <Label>Name</Label>
                <Input value={row.name} onChange={(e) => updateStakeholder(index, { name: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label>Email</Label>
                <Input value={row.email} onChange={(e) => updateStakeholder(index, { email: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label>Persona</Label>
                <Select value={row.persona} onValueChange={(v) => updateStakeholder(index, { persona: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PERSONAS.map((p) => (
                      <SelectItem key={p} value={p}>
                        {p.replaceAll('_', ' ')}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button variant="ghost" size="sm" onClick={() => removeStakeholderRow(index)}>
                Remove
              </Button>
            </div>
          ))}
        </div>
        <Button variant="outline" size="sm" onClick={addStakeholderRow}>
          + Add stakeholder
        </Button>

        <div className="flex gap-2 pt-4">
          <Button variant="outline" onClick={() => setStep('intake')}>
            Back
          </Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Saving…' : 'Finish'}
          </Button>
        </div>
      </TabsContent>
    </Tabs>
  );
}
