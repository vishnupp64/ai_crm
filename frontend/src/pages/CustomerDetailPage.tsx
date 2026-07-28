import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Mail,
  Phone,
  Globe,
  Building,
  MapPin,
  Briefcase,
  Calendar,
  MessageSquare,
  Video,
  CheckSquare,
  Sparkles,
  Target,
  TrendingUp,
  Plus,
  Tag,
  FileText,
  Send,
  Brain,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  useCustomer,
  useCreateConversation,
  useCreateOpportunity,
  useCreateTask,
  useSummarizeConversation,
  useGenerateFollowUpEmail,
  useAnalyzeSentiment,
  useSuggestNextAction,
  useSummarizeCustomer,
  useRunAllAIFunctions,
  usePredictOpportunity,
} from '@/hooks/useApi';
import { LoadingScreen, EmptyState, ConversationIcon } from '@/components/ui';
import { Modal } from '@/components/ui/Modal';
import { Avatar } from '@/components/ui/Avatar';
import {
  Badge,
  StageBadge,
  SentimentBadge,
  PriorityBadge,
  StatusBadge,
} from '@/components/ui/Badge';
import {
  formatCurrency,
  formatFullName,
  formatDate,
  formatRelativeDate,
  formatDateTime,
  cn,
} from '@/lib/utils';
import { ConversationType, OpportunityStage, TaskPriority } from '@/types';

const conversationSchema = z.object({
  type: z.nativeEnum(ConversationType),
  title: z.string().min(1, 'Title is required'),
  content: z.string().min(1, 'Content is required'),
  occurredAt: z.string().optional(),
});

const opportunitySchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  value: z.coerce.number().min(0, 'Value must be positive').optional(),
  expectedCloseDate: z.string().optional(),
  stage: z.nativeEnum(OpportunityStage).optional(),
});

const taskSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  dueDate: z.string().optional(),
});

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data, isLoading, refetch } = useCustomer(id!);

  const [activeTab, setActiveTab] = useState<'overview' | 'conversations' | 'opportunities' | 'tasks'>('overview');
  const [convModal, setConvModal] = useState(false);
  const [oppModal, setOppModal] = useState(false);
  const [taskModal, setTaskModal] = useState(false);
  const [aiResult, setAiResult] = useState<{ type: string; title: string; data: any } | null>(null);
  const [aiRunning, setAiRunning] = useState(false);

  const customer = data?.data;

  const createConv = useCreateConversation({
    onSuccess: () => {
      toast.success('Conversation added');
      setConvModal(false);
      refetch();
    },
  });

  const createOpp = useCreateOpportunity({
    onSuccess: () => {
      toast.success('Opportunity created');
      setOppModal(false);
      refetch();
    },
  });

  const createTask = useCreateTask({
    onSuccess: () => {
      toast.success('Task created');
      setTaskModal(false);
      refetch();
    },
  });

  const summarizeConv = useSummarizeConversation();
  const generateEmail = useGenerateFollowUpEmail();
  const analyzeSent = useAnalyzeSentiment();
  const suggestNext = useSuggestNextAction();
  const summarizeCust = useSummarizeCustomer();
  const predictOpp = usePredictOpportunity();
  const runAllAI = useRunAllAIFunctions();

  const { register: regConv, handleSubmit: hConv, formState: { errors: errConv }, reset: resetConv } =
    useForm({ resolver: zodResolver(conversationSchema), defaultValues: { type: 'EMAIL' as ConversationType, title: '', content: '' } });

  const { register: regOpp, handleSubmit: hOpp, formState: { errors: errOpp }, reset: resetOpp } =
    useForm({ resolver: zodResolver(opportunitySchema), defaultValues: { title: '', value: 0, stage: 'LEAD' as OpportunityStage } });

  const { register: regTask, handleSubmit: hTask, formState: { errors: errTask }, reset: resetTask } =
    useForm({ resolver: zodResolver(taskSchema), defaultValues: { title: '', priority: 'MEDIUM' as TaskPriority } });

  if (isLoading || !customer) {
    return <LoadingScreen text="Loading customer..." />;
  }

  const handleAIAction = async (action: string, payload?: any) => {
    setAiRunning(true);
    try {
      let result: any;
      switch (action) {
        case 'runAll':
          result = await runAllAI.mutateAsync(id!);
          setAiResult({ type: 'all', title: 'AI Customer Analysis', data: result.data });
          break;
        case 'summarizeCustomer':
          result = await summarizeCust.mutateAsync(id!);
          setAiResult({ type: 'customerSummary', title: 'Customer Profile Summary', data: result.data });
          break;
        case 'suggestNext':
          result = await suggestNext.mutateAsync(id!);
          setAiResult({ type: 'nextAction', title: 'Suggested Next Action', data: result.data });
          break;
        case 'summarizeConv':
          result = await summarizeConv.mutateAsync(payload.conversationId);
          setAiResult({ type: 'summary', title: 'Conversation Summary', data: result.data });
          break;
        case 'generateEmail':
          result = await generateEmail.mutateAsync(payload.conversationId);
          setAiResult({ type: 'email', title: 'Follow-Up Email', data: result.data });
          break;
        case 'analyzeSent':
          result = await analyzeSent.mutateAsync(payload.conversationId);
          setAiResult({ type: 'sentiment', title: 'Sentiment Analysis', data: result.data });
          break;
        case 'predictOpp':
          result = await predictOpp.mutateAsync(payload.opportunityId);
          setAiResult({ type: 'prediction', title: 'Opportunity Prediction', data: result.data });
          break;
      }
      refetch();
      toast.success('AI analysis complete!');
    } catch (err: any) {
      toast.error(err.message || 'AI request failed. Check your Gemini API key.');
    } finally {
      setAiRunning(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-2">
        <button onClick={() => navigate('/customers')} className="p-2 rounded-lg text-slate-500 hover:bg-white hover:text-slate-700 border border-slate-200 transition-colors">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {formatFullName(customer.firstName, customer.lastName)}
          </h1>
          {customer.company && <p className="text-sm text-slate-500">{customer.jobTitle ? `${customer.jobTitle} at ` : ''}{customer.company}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
          <div className="card p-6">
            <div className="flex flex-col items-center text-center pb-6 border-b border-slate-100">
              <Avatar firstName={customer.firstName} lastName={customer.lastName} size="xl" src={customer.avatar} />
              <h3 className="mt-4 text-lg font-semibold text-slate-900">{formatFullName(customer.firstName, customer.lastName)}</h3>
              {customer.jobTitle && <p className="text-sm text-slate-500">{customer.jobTitle}</p>}
              {customer.company && <p className="text-sm text-slate-600 font-medium">{customer.company}</p>}
              {customer.tags?.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-4 justify-center">
                  {customer.tags.map((tag) => (
                    <Badge key={tag} variant="primary">
                      <Tag className="w-3 h-3 mr-0.5" />
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 space-y-3">
              {customer.email && (
                <div className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-slate-50 transition-colors">
                  <div className="w-8 h-8 rounded-lg bg-brand-50 flex items-center justify-center text-brand-600 flex-shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-slate-400">Email</p>
                    <a href={`mailto:${customer.email}`} className="text-sm font-medium text-slate-900 hover:text-brand-600 truncate block">{customer.email}</a>
                  </div>
                </div>
              )}
              {customer.phone && (
                <div className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-slate-50 transition-colors">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600 flex-shrink-0">
                    <Phone className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-slate-400">Phone</p>
                    <p className="text-sm font-medium text-slate-900">{customer.phone}</p>
                  </div>
                </div>
              )}
              {customer.website && (
                <div className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-slate-50 transition-colors">
                  <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center text-purple-600 flex-shrink-0">
                    <Globe className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-slate-400">Website</p>
                    <a href={customer.website} target="_blank" rel="noreferrer" className="text-sm font-medium text-slate-900 hover:text-brand-600 truncate block">{customer.website}</a>
                  </div>
                </div>
              )}
              {(customer.address || customer.city || customer.state) && (
                <div className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-slate-50 transition-colors">
                  <div className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center text-orange-600 flex-shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-slate-400">Location</p>
                    <p className="text-sm font-medium text-slate-900">
                      {[customer.city, customer.state, customer.country].filter(Boolean).join(', ')}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 mt-6 pt-6 border-t border-slate-100">
              <div className="text-center p-3 rounded-xl bg-slate-50">
                <p className="text-lg font-bold text-slate-900">{customer.conversations?.length || 0}</p>
                <p className="text-[10px] text-slate-500 uppercase tracking-wide mt-0.5">Conversations</p>
              </div>
              <div className="text-center p-3 rounded-xl bg-brand-50/50">
                <p className="text-lg font-bold text-slate-900">{customer.opportunities?.length || 0}</p>
                <p className="text-[10px] text-slate-500 uppercase tracking-wide mt-0.5">Deals</p>
              </div>
              <div className="text-center p-3 rounded-xl bg-amber-50/50">
                <p className="text-lg font-bold text-slate-900">{customer.tasks?.filter((t: any) => t.status !== 'COMPLETED').length || 0}</p>
                <p className="text-[10px] text-slate-500 uppercase tracking-wide mt-0.5">Tasks</p>
              </div>
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-purple-500/10 via-indigo-500/10 to-brand-500/10 border-b border-slate-100">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">AI Insights</h3>
                    <p className="text-xs text-slate-500">Gemini AI Powered</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="p-4 space-y-2">
              <button
                onClick={() => handleAIAction('runAll')}
                disabled={aiRunning}
                className="w-full flex items-center gap-3 p-3 rounded-xl bg-gradient-to-r from-brand-50 to-indigo-50 hover:from-brand-100 hover:to-indigo-100 border border-brand-100 transition-colors disabled:opacity-50"
              >
                <Brain className="w-5 h-5 text-brand-600" />
                <div className="text-left flex-1">
                  <p className="text-sm font-semibold text-slate-900">Full AI Analysis</p>
                  <p className="text-xs text-slate-500">Run all AI functions</p>
                </div>
                {aiRunning && <Loader2 className="w-4 h-4 animate-spin text-brand-600" />}
              </button>
              <button
                onClick={() => handleAIAction('summarizeCustomer')}
                disabled={aiRunning}
                className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-100 transition-colors disabled:opacity-50"
              >
                <FileText className="w-5 h-5 text-slate-500" />
                <div className="text-left flex-1">
                  <p className="text-sm font-medium text-slate-700">Customer Summary</p>
                  <p className="text-xs text-slate-500">Profile overview & insights</p>
                </div>
              </button>
              <button
                onClick={() => handleAIAction('suggestNext')}
                disabled={aiRunning}
                className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-100 transition-colors disabled:opacity-50"
              >
                <TrendingUp className="w-5 h-5 text-slate-500" />
                <div className="text-left flex-1">
                  <p className="text-sm font-medium text-slate-700">Next Best Action</p>
                  <p className="text-xs text-slate-500">AI recommended next step</p>
                </div>
              </button>
            </div>
          </div>

          {customer.notes && (
            <div className="card p-6">
              <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Notes
              </h3>
              <p className="text-sm text-slate-600 whitespace-pre-wrap leading-relaxed">{customer.notes}</p>
            </div>
          )}
        </div>

        <div className="lg:col-span-2 space-y-6">
          <div className="flex gap-1 p-1 bg-slate-100 rounded-xl w-fit">
            {(['overview', 'conversations', 'opportunities', 'tasks'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={cn(
                  'px-4 py-2 rounded-lg text-sm font-medium transition-all',
                  activeTab === tab ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                )}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="card p-5">
                  <p className="text-xs text-slate-500 uppercase tracking-wide">Total Pipeline</p>
                  <p className="mt-1.5 text-2xl font-bold text-slate-900">
                    {formatCurrency(
                      (customer.opportunities || []).reduce(
                        (sum: number, o: any) => sum + Number(o.value || 0),
                        0
                      )
                    )}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">{customer.opportunities?.length || 0} total deals</p>
                </div>
                <div className="card p-5">
                  <p className="text-xs text-slate-500 uppercase tracking-wide">Active Deals</p>
                  <p className="mt-1.5 text-2xl font-bold text-brand-600">
                    {(customer.opportunities || []).filter((o: any) => o.stage !== 'WON' && o.stage !== 'LOST').length || 0}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">in active pipeline</p>
                </div>
              </div>

              <div className="card">
                <div className="flex items-center justify-between card-header">
                  <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                    <MessageSquare className="w-4 h-4" />
                    Recent Conversations
                  </h3>
                  <button onClick={() => { setActiveTab('conversations'); setConvModal(true); }} className="btn-primary btn-sm">
                    <Plus className="w-3.5 h-3.5 mr-1" /> Add
                  </button>
                </div>
                <div className="p-2">
                  {!customer.conversations?.length ? (
                    <EmptyState title="No conversations yet" description="Log your first interaction" />
                  ) : (
                    <div className="space-y-1">
                      {customer.conversations.slice(0, 5).map((conv: any) => (
                        <div key={conv.id} className="p-3 rounded-xl hover:bg-slate-50 transition-colors">
                          <div className="flex items-start gap-3">
                            <div className="p-2 rounded-lg bg-slate-100">
                              <ConversationIcon type={conv.type} className="text-slate-600" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-sm font-medium text-slate-900 truncate">{conv.title}</p>
                                <div className="flex items-center gap-2 flex-shrink-0">
                                  <SentimentBadge sentiment={conv.sentiment} score={conv.sentimentScore} />
                                  <span className="text-xs text-slate-400 whitespace-nowrap">{formatRelativeDate(conv.occurredAt)}</span>
                                </div>
                              </div>
                              {conv.summary && <p className="mt-1 text-xs text-slate-500 line-clamp-2">{conv.summary}</p>}
                              <div className="flex items-center gap-1 mt-2">
                                <button onClick={() => handleAIAction('summarizeConv', { conversationId: conv.id })} className="text-xs px-2 py-1 rounded-md hover:bg-brand-50 text-brand-600 transition-colors">
                                  <Sparkles className="w-3 h-3 inline mr-1" /> Summary
                                </button>
                                <button onClick={() => handleAIAction('generateEmail', { conversationId: conv.id })} className="text-xs px-2 py-1 rounded-md hover:bg-purple-50 text-purple-600 transition-colors">
                                  <Send className="w-3 h-3 inline mr-1" /> Email
                                </button>
                                <button onClick={() => handleAIAction('analyzeSent', { conversationId: conv.id })} className="text-xs px-2 py-1 rounded-md hover:bg-emerald-50 text-emerald-600 transition-colors">
                                  🎯 Sentiment
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="card">
                <div className="flex items-center justify-between card-header">
                  <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                    <Target className="w-4 h-4" />
                    Open Opportunities
                  </h3>
                  <button onClick={() => { setActiveTab('opportunities'); setOppModal(true); }} className="btn-primary btn-sm">
                    <Plus className="w-3.5 h-3.5 mr-1" /> New Deal
                  </button>
                </div>
                <div className="p-2">
                  {!customer.opportunities?.filter((o: any) => o.stage !== 'WON' && o.stage !== 'LOST').length ? (
                    <EmptyState title="No open deals" description="Create an opportunity to track this deal" />
                  ) : (
                    <div className="space-y-1">
                      {customer.opportunities
                        ?.filter((o: any) => o.stage !== 'WON' && o.stage !== 'LOST')
                        .map((opp: any) => (
                          <div key={opp.id} className="p-3 rounded-xl hover:bg-slate-50 transition-colors">
                            <div className="flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="text-sm font-medium text-slate-900">{opp.title}</p>
                                  <StageBadge stage={opp.stage} />
                                </div>
                                <div className="flex items-center gap-3 mt-1">
                                  <span className="text-sm font-semibold text-slate-900">{formatCurrency(Number(opp.value))}</span>
                                  {opp.probability != null && (
                                    <span className="text-xs text-slate-500">{opp.probability}% probability</span>
                                  )}
                                  {opp.expectedCloseDate && (
                                    <span className="text-xs text-slate-500 flex items-center gap-1">
                                      <Calendar className="w-3 h-3" /> {formatDate(opp.expectedCloseDate)}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <button
                                onClick={() => handleAIAction('predictOpp', { opportunityId: opp.id })}
                                className="p-2 rounded-lg hover:bg-gradient-to-br hover:from-purple-50 hover:to-brand-50 text-brand-600 transition-colors flex-shrink-0"
                                title="AI Prediction"
                              >
                                <Sparkles className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'conversations' && (
            <div className="card">
              <div className="flex items-center justify-between card-header">
                <h3 className="font-semibold text-slate-900">All Conversations</h3>
                <button onClick={() => setConvModal(true)} className="btn-primary btn-sm">
                  <Plus className="w-3.5 h-3.5 mr-1" /> Add Conversation
                </button>
              </div>
              <div className="p-4">
                {!customer.conversations?.length ? (
                  <EmptyState
                    title="No conversations"
                    description="Log emails, calls, meetings, and chats here"
                    action={{ label: 'Add Conversation', onClick: () => setConvModal(true) }}
                  />
                ) : (
                  <div className="relative">
                    <div className="absolute left-5 top-2 bottom-2 w-0.5 bg-slate-100" />
                    <div className="space-y-5">
                      {customer.conversations.map((conv: any) => (
                        <div key={conv.id} className="relative pl-14">
                          <div className="absolute left-2 top-1 w-7 h-7 rounded-xl bg-white border-2 border-slate-100 flex items-center justify-center shadow-sm">
                            <ConversationIcon type={conv.type} className="text-brand-600" />
                          </div>
                          <div className="p-4 rounded-xl border border-slate-100 bg-white hover:border-slate-200 hover:shadow-card transition-all">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <div className="flex items-center gap-2">
                                  <h4 className="text-sm font-semibold text-slate-900">{conv.title}</h4>
                                  <Badge variant="slate">{conv.type}</Badge>
                                </div>
                                <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                                  <span className="flex items-center gap-1">
                                    <Calendar className="w-3 h-3" /> {formatDateTime(conv.occurredAt)}
                                  </span>
                                  <SentimentBadge sentiment={conv.sentiment} score={conv.sentimentScore} />
                                </div>
                              </div>
                            </div>
                            <div className="mt-3 p-3 rounded-lg bg-slate-50/50 border border-slate-100">
                              <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{conv.content}</p>
                            </div>
                            {conv.summary && (
                              <div className="mt-3 p-3 rounded-lg bg-brand-50/50 border border-brand-100">
                                <p className="text-xs font-semibold text-brand-700 mb-1 flex items-center gap-1">
                                  <Sparkles className="w-3 h-3" /> AI Summary
                                </p>
                                <p className="text-sm text-slate-700">{conv.summary}</p>
                              </div>
                            )}
                            <div className="flex items-center gap-2 mt-3 flex-wrap">
                              <button onClick={() => handleAIAction('summarizeConv', { conversationId: conv.id })} className="btn-secondary btn-sm">
                                <Sparkles className="w-3.5 h-3.5 mr-1" /> Summarize
                              </button>
                              <button onClick={() => handleAIAction('generateEmail', { conversationId: conv.id })} className="btn-secondary btn-sm">
                                <Send className="w-3.5 h-3.5 mr-1" /> Follow-up Email
                              </button>
                              <button onClick={() => handleAIAction('analyzeSent', { conversationId: conv.id })} className="btn-secondary btn-sm">
                                Analyze Sentiment
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'opportunities' && (
            <div className="card">
              <div className="flex items-center justify-between card-header">
                <h3 className="font-semibold text-slate-900">Opportunities</h3>
                <button onClick={() => setOppModal(true)} className="btn-primary btn-sm">
                  <Plus className="w-3.5 h-3.5 mr-1" /> New Deal
                </button>
              </div>
              <div className="p-2">
                {!customer.opportunities?.length ? (
                  <EmptyState
                    title="No opportunities"
                    description="Track your sales pipeline here"
                    action={{ label: 'Create Deal', onClick: () => setOppModal(true) }}
                  />
                ) : (
                  <div className="divide-y divide-slate-100">
                    {customer.opportunities.map((opp: any) => (
                      <div key={opp.id} className="p-4 hover:bg-slate-50/50 transition-colors">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="text-sm font-semibold text-slate-900">{opp.title}</h4>
                              <StageBadge stage={opp.stage} />
                            </div>
                            <div className="flex items-center gap-4 mt-2 flex-wrap">
                              <span className="text-lg font-bold text-slate-900">{formatCurrency(Number(opp.value))}</span>
                              {opp.probability != null && (
                                <div className="flex items-center gap-2">
                                  <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                                    <div
                                      className="h-full bg-brand-500 rounded-full"
                                      style={{ width: `${opp.probability}%` }}
                                    />
                                  </div>
                                  <span className="text-xs font-medium text-slate-600">{opp.probability}%</span>
                                </div>
                              )}
                              {opp.expectedCloseDate && (
                                <span className="text-xs text-slate-500 flex items-center gap-1">
                                  <Calendar className="w-3.5 h-3.5" /> Expected {formatDate(opp.expectedCloseDate)}
                                </span>
                              )}
                            </div>
                            {opp.description && <p className="mt-2 text-sm text-slate-600">{opp.description}</p>}
                          </div>
                          <button
                            onClick={() => handleAIAction('predictOpp', { opportunityId: opp.id })}
                            className="p-2 rounded-lg hover:bg-gradient-to-br hover:from-purple-50 hover:to-brand-50 text-brand-600 transition-colors flex-shrink-0"
                            title="AI Deal Prediction"
                          >
                            <Sparkles className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'tasks' && (
            <div className="card">
              <div className="flex items-center justify-between card-header">
                <h3 className="font-semibold text-slate-900">Tasks</h3>
                <button onClick={() => setTaskModal(true)} className="btn-primary btn-sm">
                  <Plus className="w-3.5 h-3.5 mr-1" /> New Task
                </button>
              </div>
              <div className="p-2">
                {!customer.tasks?.length ? (
                  <EmptyState
                    title="No tasks yet"
                    description="Create follow-up tasks to stay on top of things"
                    action={{ label: 'Add Task', onClick: () => setTaskModal(true) }}
                  />
                ) : (
                  <div className="space-y-1">
                    {customer.tasks.map((task: any) => (
                      <div key={task.id} className="p-4 rounded-xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100">
                        <div className="flex items-start gap-3">
                          <div
                            className={cn(
                              'mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 cursor-pointer transition-all',
                              task.status === 'COMPLETED'
                                ? 'border-success-500 bg-success-500'
                                : 'border-slate-300 hover:border-brand-500'
                            )}
                          >
                            {task.status === 'COMPLETED' && (
                              <svg className="w-3 h-3 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                                <path d="M5 13l4 4L19 7" />
                              </svg>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <p className={cn(
                                  'text-sm font-medium',
                                  task.status === 'COMPLETED' ? 'text-slate-400 line-through' : 'text-slate-900'
                                )}>
                                  {task.title}
                                </p>
                                {task.description && (
                                  <p className="mt-1 text-xs text-slate-500">{task.description}</p>
                                )}
                              </div>
                              <div className="flex items-center gap-2 flex-shrink-0">
                                <PriorityBadge priority={task.priority} />
                                <StatusBadge status={task.status} />
                              </div>
                            </div>
                            {task.dueDate && (
                              <p className="mt-2 text-xs text-slate-500 flex items-center gap-1">
                                <CheckSquare className="w-3.5 h-3.5" /> Due {formatDate(task.dueDate)}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <Modal
        open={convModal}
        onClose={() => setConvModal(false)}
        title="Add Conversation"
        description="Log a new customer interaction"
        size="lg"
        footer={
          <div className="flex gap-2 justify-end">
            <button className="btn-secondary" onClick={() => setConvModal(false)}>Cancel</button>
            <button
              className="btn-primary"
              onClick={() => {
                hConv((data) => createConv.mutate({ customerId: id, ...data }))();
              }}
              disabled={createConv.isPending}
            >
              {createConv.isPending ? 'Saving...' : 'Save Conversation'}
            </button>
          </div>
        }
      >
        <form className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Type *</label>
              <select {...regConv('type')} className="input">
                {Object.values(ConversationType).map((type) => (
                  <option key={type} value={type}>{type.charAt(0) + type.slice(1).toLowerCase()}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Date</label>
              <input type="datetime-local" {...regConv('occurredAt')} className="input" />
            </div>
          </div>
          <div>
            <label className="label">Title *</label>
            <input {...regConv('title')} className="input" placeholder="e.g. Discovery Call" />
            {errConv.title && <p className="mt-1 text-xs text-danger-600">{errConv.title.message}</p>}
          </div>
          <div>
            <label className="label">Content / Notes *</label>
            <textarea {...regConv('content')} className="textarea min-h-[180px]" placeholder="Detailed notes about this conversation..." />
            {errConv.content && <p className="mt-1 text-xs text-danger-600">{errConv.content.message}</p>}
          </div>
        </form>
      </Modal>

      <Modal
        open={oppModal}
        onClose={() => setOppModal(false)}
        title="New Opportunity"
        description="Create a new deal in your pipeline"
        footer={
          <div className="flex gap-2 justify-end">
            <button className="btn-secondary" onClick={() => setOppModal(false)}>Cancel</button>
            <button
              className="btn-primary"
              onClick={() => {
                hOpp((data) => createOpp.mutate({ customerId: id, ...data }))();
              }}
              disabled={createOpp.isPending}
            >
              {createOpp.isPending ? 'Creating...' : 'Create Deal'}
            </button>
          </div>
        }
      >
        <form className="space-y-4">
          <div>
            <label className="label">Deal Title *</label>
            <input {...regOpp('title')} className="input" placeholder="e.g. Enterprise License 2024" />
            {errOpp.title && <p className="mt-1 text-xs text-danger-600">{errOpp.title.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Value ($)</label>
              <input type="number" {...regOpp('value')} className="input" placeholder="0" />
            </div>
            <div>
              <label className="label">Stage</label>
              <select {...regOpp('stage')} className="input">
                {Object.values(OpportunityStage).map((stage) => (
                  <option key={stage} value={stage}>{stage.charAt(0) + stage.slice(1).toLowerCase()}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="label">Expected Close Date</label>
            <input type="date" {...regOpp('expectedCloseDate')} className="input" />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea {...regOpp('description')} className="textarea" placeholder="Deal details..." />
          </div>
        </form>
      </Modal>

      <Modal
        open={taskModal}
        onClose={() => setTaskModal(false)}
        title="New Task"
        description="Create a follow-up task"
        footer={
          <div className="flex gap-2 justify-end">
            <button className="btn-secondary" onClick={() => setTaskModal(false)}>Cancel</button>
            <button
              className="btn-primary"
              onClick={() => {
                hTask((data) => createTask.mutate({ customerId: id, ...data }))();
              }}
              disabled={createTask.isPending}
            >
              {createTask.isPending ? 'Creating...' : 'Create Task'}
            </button>
          </div>
        }
      >
        <form className="space-y-4">
          <div>
            <label className="label">Title *</label>
            <input {...regTask('title')} className="input" placeholder="e.g. Follow up on proposal" />
            {errTask.title && <p className="mt-1 text-xs text-danger-600">{errTask.title.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Priority</label>
              <select {...regTask('priority')} className="input">
                {Object.values(TaskPriority).map((p) => (
                  <option key={p} value={p}>{p.charAt(0) + p.slice(1).toLowerCase()}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Due Date</label>
              <input type="date" {...regTask('dueDate')} className="input" />
            </div>
          </div>
          <div>
            <label className="label">Description</label>
            <textarea {...regTask('description')} className="textarea" placeholder="Task details..." />
          </div>
        </form>
      </Modal>

      <Modal
        open={!!aiResult}
        onClose={() => setAiResult(null)}
        title={aiResult?.title || 'AI Result'}
        size="xl"
      >
        {aiResult && (
          <div className="space-y-4">
            {aiResult.type === 'all' && Object.entries(aiResult.data).map(([key, val]: any) => (
              <div key={key} className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                <h4 className="text-sm font-semibold text-brand-700 mb-2 flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  {key.replace(/([A-Z])/g, ' $1').replace(/^./, (s: string) => s.toUpperCase())}
                </h4>
                <pre className="text-xs text-slate-700 whitespace-pre-wrap font-sans bg-white p-3 rounded-lg border border-slate-100">
                  {JSON.stringify(val, null, 2)}
                </pre>
              </div>
            ))}

            {(aiResult.type === 'summary' || aiResult.type === 'customerSummary') && (
              <>
                <div className="p-4 rounded-xl bg-brand-50 border border-brand-100">
                  <h4 className="text-sm font-semibold text-brand-700 mb-2 flex items-center gap-2">
                    <FileText className="w-4 h-4" /> Summary
                  </h4>
                  <p className="text-sm text-slate-800 leading-relaxed">{aiResult.data.summary || aiResult.data.overview}</p>
                </div>
                {aiResult.data.keyTopics && (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                    <h4 className="text-sm font-semibold text-slate-700 mb-2">Key Topics</h4>
                    <div className="flex flex-wrap gap-2">
                      {aiResult.data.keyTopics.map((t: string, i: number) => (
                        <Badge key={i} variant="primary">{t}</Badge>
                      ))}
                    </div>
                  </div>
                )}
                {aiResult.data.actionItems && (
                  <div className="p-4 rounded-xl bg-warning-50 border border-warning-100">
                    <h4 className="text-sm font-semibold text-warning-700 mb-2">Action Items</h4>
                    <ul className="space-y-1.5">
                      {aiResult.data.actionItems.map((a: string, i: number) => (
                        <li key={i} className="text-sm text-slate-700 flex items-start gap-2">
                          <CheckSquare className="w-4 h-4 mt-0.5 text-warning-600 flex-shrink-0" />
                          {a}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {aiResult.data.healthScore != null && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 rounded-xl bg-success-50 border border-success-100">
                      <h4 className="text-sm font-semibold text-success-700 mb-1">Health Score</h4>
                      <p className="text-3xl font-bold text-success-600">{aiResult.data.healthScore}/100</p>
                    </div>
                    <div className="p-4 rounded-xl bg-purple-50 border border-purple-100">
                      <h4 className="text-sm font-semibold text-purple-700 mb-1">Customer Tier</h4>
                      <p className="text-xl font-bold text-purple-600">{aiResult.data.customerTier}</p>
                    </div>
                  </div>
                )}
                {aiResult.data.nextSteps && (
                  <div className="p-4 rounded-xl bg-brand-50 border border-brand-100">
                    <h4 className="text-sm font-semibold text-brand-700 mb-2">Next Steps</h4>
                    <ol className="space-y-1.5 list-decimal list-inside">
                      {aiResult.data.nextSteps.map((s: string, i: number) => (
                        <li key={i} className="text-sm text-slate-700">{s}</li>
                      ))}
                    </ol>
                  </div>
                )}
              </>
            )}

            {aiResult.type === 'email' && (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <p className="text-xs font-medium text-slate-500">Subject</p>
                  <p className="text-sm font-semibold text-slate-900 mt-0.5">{aiResult.data.subject}</p>
                </div>
                <div className="p-4 rounded-xl border border-slate-100 bg-white">
                  <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                    {aiResult.data.greeting && <span className="block mb-3">{aiResult.data.greeting}</span>}
                    {aiResult.data.body}
                    {aiResult.data.closing && <span className="block mt-3">{aiResult.data.closing}</span>}
                  </p>
                </div>
                <div className="flex justify-end gap-2">
                  <button className="btn-secondary" onClick={() => { navigator.clipboard.writeText(`${aiResult.data.greeting}\n\n${aiResult.data.body}\n\n${aiResult.data.closing}`); toast.success('Email copied!'); }}>
                    Copy Email
                  </button>
                </div>
              </div>
            )}

            {aiResult.type === 'sentiment' && (
              <div className="space-y-4">
                <div className="flex items-center justify-center p-6 rounded-xl bg-gradient-to-br from-slate-50 to-slate-100">
                  <div className="text-center">
                    <p className="text-5xl mb-2">
                      {aiResult.data.sentiment === 'POSITIVE' ? '😊' : aiResult.data.sentiment === 'NEGATIVE' ? '😟' : '😐'}
                    </p>
                    <p className="text-2xl font-bold text-slate-900">{aiResult.data.sentiment}</p>
                    <p className="text-sm text-slate-500 mt-1">{Math.round(aiResult.data.confidence * 100)}% confidence</p>
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                  <h4 className="text-sm font-semibold text-slate-700 mb-2">Explanation</h4>
                  <p className="text-sm text-slate-700">{aiResult.data.explanation}</p>
                </div>
                <div className="p-4 rounded-xl bg-warning-50 border border-warning-100">
                  <h4 className="text-sm font-semibold text-warning-700 mb-2">Key Points</h4>
                  <ul className="space-y-1.5">
                    {aiResult.data.keyPoints.map((p: string, i: number) => (
                      <li key={i} className="text-sm text-slate-700">• {p}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {aiResult.type === 'prediction' && (
              <div className="space-y-4">
                <div className="p-6 rounded-xl bg-gradient-to-br from-brand-50 to-indigo-50 border border-brand-100 text-center">
                  <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-white shadow-lg border-8 border-brand-100">
                    <span className="text-3xl font-bold text-brand-700">{aiResult.data.probability}%</span>
                  </div>
                  <p className="mt-3 text-lg font-semibold text-slate-900">Close Probability</p>
                  <p className="text-sm text-brand-700 mt-1">Predicted: {aiResult.data.predictedStage}</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="p-4 rounded-xl bg-success-50 border border-success-100">
                    <h4 className="text-sm font-semibold text-success-700 mb-2">Strengths</h4>
                    <ul className="space-y-1">
                      {aiResult.data.strengths.map((s: string, i: number) => (
                        <li key={i} className="text-xs text-slate-700">• {s}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-4 rounded-xl bg-danger-50 border border-danger-100">
                    <h4 className="text-sm font-semibold text-danger-700 mb-2">Risk Factors</h4>
                    <ul className="space-y-1">
                      {aiResult.data.riskFactors.map((r: string, i: number) => (
                        <li key={i} className="text-xs text-slate-700">• {r}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-4 rounded-xl bg-brand-50 border border-brand-100">
                    <h4 className="text-sm font-semibold text-brand-700 mb-2">Recommendations</h4>
                    <ul className="space-y-1">
                      {aiResult.data.recommendations.map((r: string, i: number) => (
                        <li key={i} className="text-xs text-slate-700">• {r}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {aiResult.type === 'nextAction' && (
              <div className="space-y-4">
                <div className={cn(
                  'p-5 rounded-xl border',
                  aiResult.data.priority === 'HIGH'
                    ? 'bg-gradient-to-br from-danger-50 to-red-50 border-danger-200'
                    : aiResult.data.priority === 'MEDIUM'
                    ? 'bg-gradient-to-br from-warning-50 to-amber-50 border-warning-200'
                    : 'bg-gradient-to-br from-slate-50 to-slate-100 border-slate-200'
                )}>
                  <div className="flex items-start gap-3">
                    <div className={cn(
                      'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm',
                      aiResult.data.priority === 'HIGH' ? 'bg-danger-500 text-white'
                        : aiResult.data.priority === 'MEDIUM' ? 'bg-warning-500 text-white'
                        : 'bg-slate-400 text-white'
                    )}>
                      <Target className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <PriorityBadge priority={aiResult.data.priority} />
                        <span className="text-xs text-slate-500">Suggested deadline: {aiResult.data.suggestedDeadline}</span>
                      </div>
                      <p className="text-base font-semibold text-slate-900">{aiResult.data.action}</p>
                    </div>
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                  <h4 className="text-sm font-semibold text-slate-700 mb-2">Why this action</h4>
                  <p className="text-sm text-slate-700">{aiResult.data.explanation}</p>
                  <p className="mt-2 text-sm text-slate-600">
                    <span className="font-medium">Urgency:</span> {aiResult.data.urgency}
                  </p>
                </div>
                {aiResult.data.template && (
                  <div className="p-4 rounded-xl bg-white border border-slate-100">
                    <h4 className="text-sm font-semibold text-slate-700 mb-2">Template</h4>
                    <p className="text-sm text-slate-600 whitespace-pre-wrap">{aiResult.data.template}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
