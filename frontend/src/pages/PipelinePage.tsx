import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, MoreHorizontal, Calendar, TrendingUp, Sparkles, Trash2, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import {
  useOpportunities,
  useCreateOpportunity,
  useUpdateOpportunity,
  useDeleteOpportunity,
  usePredictOpportunity,
  useCustomers,
} from '@/hooks/useApi';
import { LoadingScreen, EmptyState, ConversationIcon } from '@/components/ui';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { Avatar } from '@/components/ui/Avatar';
import { StageBadge } from '@/components/ui/Badge';
import { formatCurrency, formatFullName, formatDate, cn } from '@/lib/utils';
import { OpportunityStage, Opportunity } from '@/types';

const STAGES: OpportunityStage[] = ['LEAD', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST'];

const STAGE_STYLES: Record<OpportunityStage, { bg: string; border: string; accent: string; label: string }> = {
  LEAD: { bg: 'bg-slate-50', border: 'border-slate-200', accent: 'bg-slate-400', label: 'Lead' },
  QUALIFIED: { bg: 'bg-brand-50/50', border: 'border-brand-200', accent: 'bg-brand-500', label: 'Qualified' },
  PROPOSAL: { bg: 'bg-warning-50/50', border: 'border-warning-200', accent: 'bg-warning-500', label: 'Proposal' },
  NEGOTIATION: { bg: 'bg-purple-50/50', border: 'border-purple-200', accent: 'bg-purple-500', label: 'Negotiation' },
  WON: { bg: 'bg-success-50/50', border: 'border-success-200', accent: 'bg-success-500', label: 'Won' },
  LOST: { bg: 'bg-danger-50/50', border: 'border-danger-200', accent: 'bg-danger-500', label: 'Lost' },
};

const oppSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  customerId: z.string().min(1, 'Customer is required'),
  description: z.string().optional(),
  value: z.coerce.number().min(0).optional(),
  probability: z.coerce.number().int().min(0).max(100).optional(),
  expectedCloseDate: z.string().optional(),
  stage: z.nativeEnum(OpportunityStage).optional(),
});

export default function PipelinePage() {
  const { data, isLoading } = useOpportunities();
  const { data: customersData } = useCustomers({ limit: 100 });
  const [formOpen, setFormOpen] = useState(false);
  const [editingOpp, setEditingOpp] = useState<Opportunity | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<OpportunityStage | null>(null);
  const [predictResult, setPredictResult] = useState<{ open: boolean; title: string; result: any }>({ open: false, title: '', result: null });

  const opportunities = data?.data || [];
  const customers = customersData?.data || [];

  const createMutation = useCreateOpportunity({
    onSuccess: () => { toast.success('Deal created'); setFormOpen(false); reset(); },
    onError: (e: any) => toast.error(e.message || 'Failed to create deal'),
  });

  const updateMutation = useUpdateOpportunity({
    onSuccess: () => {
      toast.success('Deal updated');
      setFormOpen(false);
      setEditingOpp(null);
      reset();
    },
    onError: (e: any) => toast.error(e.message || 'Failed to update deal'),
  });

  const deleteMutation = useDeleteOpportunity({
    onSuccess: () => toast.success('Deal deleted'),
  });

  const predictMutation = usePredictOpportunity();

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, setValue, watch } = useForm({
    resolver: zodResolver(oppSchema),
    defaultValues: {
      title: '',
      customerId: '',
      value: 0,
      probability: 20,
      stage: 'LEAD' as OpportunityStage,
    },
  });

  const opportunitiesByStage = STAGES.reduce((acc, stage) => {
    acc[stage] = opportunities.filter((o: any) => o.stage === stage);
    return acc;
  }, {} as Record<OpportunityStage, Opportunity[]>);

  const stageTotals = STAGES.reduce((acc, stage) => {
    acc[stage] = opportunitiesByStage[stage].reduce(
      (sum, o) => sum + Number(o.value || 0),
      0
    );
    return acc;
  }, {} as Record<OpportunityStage, number>);

  const totalPipeline = Object.values(stageTotals).reduce((a, b) => a + b, 0) - (stageTotals.LOST || 0);

  const handleDragStart = (id: string) => setDraggedId(id);
  const handleDragEnd = () => { setDraggedId(null); setDragOverStage(null); };
  const handleDragOver = (e: React.DragEvent, stage: OpportunityStage) => { e.preventDefault(); setDragOverStage(stage); };
  const handleDrop = (stage: OpportunityStage) => {
    if (draggedId && draggedId !== null) {
      updateMutation.mutate({ id: draggedId, data: { stage } });
    }
    setDraggedId(null);
    setDragOverStage(null);
  };

  const openCreate = () => {
    setEditingOpp(null);
    reset({ title: '', customerId: '', value: 0, probability: 20, stage: 'LEAD' });
    setFormOpen(true);
  };

  const openEdit = (opp: Opportunity) => {
    setEditingOpp(opp);
    reset({
      title: opp.title,
      customerId: opp.customerId,
      description: opp.description || '',
      value: Number(opp.value),
      probability: opp.probability || 0,
      expectedCloseDate: opp.expectedCloseDate ? opp.expectedCloseDate.split('T')[0] : '',
      stage: opp.stage,
    });
    setFormOpen(true);
  };

  const onSubmit = (formData: any) => {
    const cleaned = {
      ...formData,
      description: formData.description || undefined,
      expectedCloseDate: formData.expectedCloseDate || undefined,
    };
    if (editingOpp) {
      updateMutation.mutate({ id: editingOpp.id, data: cleaned });
    } else {
      createMutation.mutate(cleaned);
    }
  };

  const handlePredict = async (opp: Opportunity) => {
    try {
      const res = await predictMutation.mutateAsync(opp.id);
      setPredictResult({ open: true, title: `${opp.title} - AI Prediction`, result: res.data });
    } catch (e: any) {
      toast.error(e.message || 'Prediction failed');
    }
  };

  if (isLoading) return <LoadingScreen text="Loading pipeline..." />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Pipeline</h1>
          <p className="mt-1 text-sm text-slate-500">
            {opportunities.length} deal{opportunities.length !== 1 ? 's' : ''} • Total: {formatCurrency(totalPipeline)}
          </p>
        </div>
        <button onClick={openCreate} className="btn-primary">
          <Plus className="w-4 h-4 mr-1.5" />
          New Deal
        </button>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin snap-x snap-mandatory">
        {STAGES.map((stage) => {
          const style = STAGE_STYLES[stage];
          const stageOpps = opportunitiesByStage[stage];
          const stageValue = stageTotals[stage];
          return (
            <div
              key={stage}
              className={cn(
                'flex-shrink-0 w-80 lg:w-[22rem] min-h-[60vh] rounded-2xl p-4 transition-all snap-start',
                style.bg,
                'border-2',
                dragOverStage === stage ? style.border : 'border-transparent',
                dragOverStage === stage && 'scale-[1.01] shadow-card-lg'
              )}
              onDragOver={(e) => handleDragOver(e, stage)}
              onDragLeave={() => setDragOverStage(null)}
              onDrop={() => handleDrop(stage)}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className={cn('w-2.5 h-2.5 rounded-full', style.accent)} />
                  <h3 className="text-sm font-semibold text-slate-800">{style.label}</h3>
                  <span className="px-2 py-0.5 rounded-full bg-white/70 border border-white text-xs font-medium text-slate-600">
                    {stageOpps.length}
                  </span>
                </div>
                <span className="text-xs font-semibold text-slate-600">{formatCurrency(stageValue)}</span>
              </div>

              <div className="space-y-3">
                {stageOpps.map((opp: any) => (
                  <div
                    key={opp.id}
                    draggable
                    onDragStart={() => handleDragStart(opp.id)}
                    onDragEnd={handleDragEnd}
                    className={cn(
                      'group p-4 rounded-xl bg-white shadow-card hover:shadow-card-lg border border-slate-100 cursor-grab active:cursor-grabbing transition-all animate-slide-up',
                      draggedId === opp.id && 'opacity-50 rotate-1 scale-105'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-semibold text-slate-900 truncate">{opp.title}</h4>
                      </div>
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => handlePredict(opp)}
                          className="p-1.5 rounded-md hover:bg-brand-50 text-brand-600 transition-colors"
                          title="AI Prediction"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => openEdit(opp)}
                          className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(opp.id)}
                          className="p-1.5 rounded-md hover:bg-danger-50 text-danger-500 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {opp.customer && (
                      <div className="flex items-center gap-2 mb-3">
                        <Avatar
                          firstName={opp.customer.firstName}
                          lastName={opp.customer.lastName}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-700 truncate">
                            {formatFullName(opp.customer.firstName, opp.customer.lastName)}
                          </p>
                          {opp.customer.company && (
                            <p className="text-[10px] text-slate-500 truncate">{opp.customer.company}</p>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="flex items-end justify-between gap-2 pt-3 border-t border-slate-50">
                      <div>
                        <p className="text-lg font-bold text-slate-900">{formatCurrency(Number(opp.value))}</p>
                        {opp.probability != null && (
                          <div className="flex items-center gap-1.5 mt-1">
                            <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={cn(
                                  'h-full rounded-full',
                                  opp.probability >= 70 ? 'bg-success-500'
                                    : opp.probability >= 40 ? 'bg-warning-500'
                                    : 'bg-slate-300'
                                )}
                                style={{ width: `${opp.probability}%` }}
                              />
                            </div>
                            <span className="text-[10px] font-medium text-slate-500">{opp.probability}%</span>
                          </div>
                        )}
                      </div>
                      {opp.expectedCloseDate && (
                        <div className="text-right">
                          <p className="text-[10px] text-slate-400">Expected Close</p>
                          <p className="text-xs font-medium text-slate-600 flex items-center justify-end gap-1">
                            <Calendar className="w-3 h-3" />
                            {formatDate(opp.expectedCloseDate)}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {stageOpps.length === 0 && (
                  <div
                    onDragOver={(e) => handleDragOver(e, stage)}
                    onDrop={() => handleDrop(stage)}
                    className={cn(
                      'border-2 border-dashed rounded-xl p-6 text-center transition-all',
                      dragOverStage === stage
                        ? 'border-brand-400 bg-white/70'
                        : 'border-slate-200/70'
                    )}
                  >
                    <p className="text-xs text-slate-400">
                      Drag deals here or click <span className="font-semibold">+ New Deal</span>
                    </p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingOpp ? 'Edit Deal' : 'New Deal'}
        description={editingOpp ? 'Update opportunity details' : 'Add a new deal to your pipeline'}
        size="lg"
        footer={
          <div className="flex gap-2 justify-end">
            <button className="btn-secondary" onClick={() => setFormOpen(false)}>Cancel</button>
            <button
              className="btn-primary"
              onClick={handleSubmit(onSubmit)}
              disabled={isSubmitting || createMutation.isPending || updateMutation.isPending}
            >
              {editingOpp ? 'Save Changes' : 'Create Deal'}
            </button>
          </div>
        }
      >
        <form className="space-y-4">
          <div>
            <label className="label">Deal Title *</label>
            <input {...register('title')} className="input" placeholder="e.g. Enterprise License Q1" />
            {errors.title && <p className="mt-1 text-xs text-danger-600">{(errors.title as any).message}</p>}
          </div>

          <div>
            <label className="label">Customer *</label>
            <select {...register('customerId')} className="input">
              <option value="">Select a customer</option>
              {customers.map((c: any) => (
                <option key={c.id} value={c.id}>
                  {formatFullName(c.firstName, c.lastName)}
                  {c.company && ` - ${c.company}`}
                </option>
              ))}
            </select>
            {errors.customerId && <p className="mt-1 text-xs text-danger-600">{(errors.customerId as any).message}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label">Value ($)</label>
              <input type="number" {...register('value')} className="input" placeholder="0" />
            </div>
            <div>
              <label className="label">Probability (%)</label>
              <input type="number" {...register('probability')} className="input" min={0} max={100} />
            </div>
            <div>
              <label className="label">Stage</label>
              <select {...register('stage')} className="input">
                {STAGES.map((s) => (
                  <option key={s} value={s}>{STAGE_STYLES[s].label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="label">Expected Close Date</label>
            <input type="date" {...register('expectedCloseDate')} className="input" />
          </div>

          <div>
            <label className="label">Description</label>
            <textarea {...register('description')} className="textarea" placeholder="Deal context, stakeholders, etc." />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={() => deleteConfirm && deleteMutation.mutate(deleteConfirm)}
        title="Delete Deal"
        description="This will permanently remove this opportunity from your pipeline."
        confirmText="Delete Deal"
      />

      <Modal
        open={predictResult.open}
        onClose={() => setPredictResult({ open: false, title: '', result: null })}
        title={predictResult.title}
        size="lg"
      >
        {predictResult.result && (
          <div className="space-y-4">
            <div className="p-6 rounded-xl bg-gradient-to-br from-brand-50 to-indigo-50 border border-brand-100 text-center">
              <div className="inline-flex items-center justify-center w-28 h-28 rounded-full bg-white shadow-lg border-8 border-brand-100">
                <div>
                  <span className="text-4xl font-bold text-brand-700">{predictResult.result.probability}%</span>
                  <p className="text-xs text-slate-500 mt-0.5">to close</p>
                </div>
              </div>
              <p className="mt-4 text-lg font-semibold text-slate-900 flex items-center justify-center gap-2">
                <TrendingUp className="w-5 h-5 text-brand-600" />
                Predicted: {predictResult.result.predictedStage}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-4 rounded-xl bg-success-50 border border-success-100">
                <h4 className="text-xs font-bold text-success-700 uppercase tracking-wide mb-2">Strengths</h4>
                <ul className="space-y-1.5">
                  {predictResult.result.strengths?.map((s: string, i: number) => (
                    <li key={i} className="text-xs text-slate-700">✓ {s}</li>
                  ))}
                </ul>
              </div>
              <div className="p-4 rounded-xl bg-danger-50 border border-danger-100">
                <h4 className="text-xs font-bold text-danger-700 uppercase tracking-wide mb-2">Risks</h4>
                <ul className="space-y-1.5">
                  {predictResult.result.riskFactors?.map((r: string, i: number) => (
                    <li key={i} className="text-xs text-slate-700">⚠ {r}</li>
                  ))}
                </ul>
              </div>
              <div className="p-4 rounded-xl bg-brand-50 border border-brand-100">
                <h4 className="text-xs font-bold text-brand-700 uppercase tracking-wide mb-2">Recommendations</h4>
                <ul className="space-y-1.5">
                  {predictResult.result.recommendations?.map((r: string, i: number) => (
                    <li key={i} className="text-xs text-slate-700">→ {r}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
              <h4 className="text-sm font-semibold text-slate-700 mb-2">Detailed Reasoning</h4>
              <ul className="space-y-1.5">
                {predictResult.result.reasoning?.map((r: string, i: number) => (
                  <li key={i} className="text-sm text-slate-700 flex items-start gap-2">
                    <span className="font-bold text-brand-600 mt-0.5">{i + 1}.</span>
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
