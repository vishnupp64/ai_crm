import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Search, Filter, Trash2, Pencil, Sparkles, Mail, Phone, MessageSquare, Video } from 'lucide-react';
import { toast } from 'sonner';
import {
  useConversations,
  useCreateConversation,
  useUpdateConversation,
  useDeleteConversation,
  useCustomers,
  useSummarizeConversation,
  useGenerateFollowUpEmail,
  useAnalyzeSentiment,
} from '@/hooks/useApi';
import { LoadingScreen, EmptyState, SearchInput, ConversationIcon } from '@/components/ui';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { Avatar } from '@/components/ui/Avatar';
import { SentimentBadge } from '@/components/ui/Badge';
import { formatFullName, formatRelativeDate, formatDateTime, cn } from '@/lib/utils';
import { ConversationType, Conversation } from '@/types';
import { Link } from 'react-router-dom';

const conversationSchema = z.object({
  customerId: z.string().min(1, 'Customer is required'),
  type: z.nativeEnum(ConversationType),
  title: z.string().min(1, 'Title is required'),
  content: z.string().min(1, 'Content is required'),
  occurredAt: z.string().optional(),
});

type ConversationForm = z.infer<typeof conversationSchema>;

const TYPE_FILTERS: { value: ConversationType | 'ALL'; label: string; icon: any }[] = [
  { value: 'ALL', label: 'All Types', icon: Filter },
  { value: 'EMAIL', label: 'Email', icon: Mail },
  { value: 'CALL', label: 'Calls', icon: Phone },
  { value: 'MEETING', label: 'Meetings', icon: Video },
  { value: 'CHAT', label: 'Chats', icon: MessageSquare },
];

export default function ConversationsPage() {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<ConversationType | 'ALL'>('ALL');
  const [formOpen, setFormOpen] = useState(false);
  const [editingConv, setEditingConv] = useState<Conversation | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<{ type: string; title: string; data: any } | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const typeQuery = typeFilter === 'ALL' ? undefined : typeFilter;

  const { data, isLoading, refetch } = useConversations({ type: typeQuery });
  const { data: customersData } = useCustomers({ limit: 100 });
  const customers = customersData?.data || [];

  const summarizeConv = useSummarizeConversation();
  const generateEmail = useGenerateFollowUpEmail();
  const analyzeSent = useAnalyzeSentiment();

  const createMutation = useCreateConversation({
    onSuccess: () => {
      toast.success('Conversation added');
      setFormOpen(false);
      reset();
    },
    onError: (e: any) => toast.error(e.message || 'Failed to add conversation'),
  });

  const updateMutation = useUpdateConversation({
    onSuccess: () => {
      toast.success('Conversation updated');
      setFormOpen(false);
      setEditingConv(null);
      reset();
    },
    onError: (e: any) => toast.error(e.message || 'Failed to update conversation'),
  });

  const deleteMutation = useDeleteConversation({
    onSuccess: () => {
      toast.success('Conversation deleted');
      setDeleteConfirm(null);
    },
  });

  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, watch } = useForm<ConversationForm>({
    resolver: zodResolver(conversationSchema),
    defaultValues: {
      type: 'EMAIL',
      title: '',
      content: '',
      customerId: '',
      occurredAt: '',
    },
  });

  const openCreate = () => {
    setEditingConv(null);
    reset({ type: 'EMAIL', title: '', content: '', customerId: '', occurredAt: '' });
    setFormOpen(true);
  };

  const openEdit = (conv: Conversation) => {
    setEditingConv(conv);
    reset({
      type: conv.type,
      title: conv.title,
      content: conv.content,
      customerId: conv.customerId,
      occurredAt: conv.occurredAt ? conv.occurredAt.split('T')[0] : '',
    });
    setFormOpen(true);
  };

  const onSubmit = (formData: ConversationForm) => {
    const cleaned = {
      ...formData,
      occurredAt: formData.occurredAt || undefined,
    };
    if (editingConv) {
      updateMutation.mutate({ id: editingConv.id, data: cleaned });
    } else {
      createMutation.mutate(cleaned);
    }
  };

  const handleAIAction = async (action: string, conversationId: string) => {
    try {
      let result: any;
      if (action === 'summarize') {
        result = await summarizeConv.mutateAsync(conversationId);
        setAiResult({ type: 'summary', title: 'Conversation Summary', data: result.data });
      } else if (action === 'email') {
        result = await generateEmail.mutateAsync(conversationId);
        setAiResult({ type: 'email', title: 'Follow-Up Email', data: result.data });
      } else if (action === 'sentiment') {
        result = await analyzeSent.mutateAsync(conversationId);
        setAiResult({ type: 'sentiment', title: 'Sentiment Analysis', data: result.data });
      }
      refetch();
      toast.success('AI analysis complete!');
    } catch (err: any) {
      toast.error(err.message || 'AI request failed');
    }
  };

  const allConversations = data?.data || [];
  const filteredConversations = allConversations.filter((c: any) =>
    !search ||
    c.title.toLowerCase().includes(search.toLowerCase()) ||
    c.content.toLowerCase().includes(search.toLowerCase()) ||
    (c.customer?.firstName && c.customer.firstName.toLowerCase().includes(search.toLowerCase())) ||
    (c.customer?.lastName && c.customer.lastName.toLowerCase().includes(search.toLowerCase()))
  );

  if (isLoading) return <LoadingScreen text="Loading conversations..." />;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Conversations</h1>
          <p className="mt-1 text-sm text-slate-500">
            {filteredConversations.length} conversation{filteredConversations.length !== 1 ? 's' : ''} logged
          </p>
        </div>
        <button onClick={openCreate} className="btn-primary">
          <Plus className="w-4 h-4 mr-1.5" />
          Log Conversation
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search conversations..."
          className="sm:max-w-md"
        />
        <div className="flex gap-1.5 overflow-x-auto scrollbar-thin">
          {TYPE_FILTERS.map((f) => {
            const Icon = f.icon;
            return (
              <button
                key={f.value}
                onClick={() => setTypeFilter(f.value)}
                className={cn(
                  'px-3.5 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors inline-flex items-center gap-1.5',
                  typeFilter === f.value
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                )}
              >
                <Icon className="w-4 h-4" />
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      {filteredConversations.length === 0 ? (
        <EmptyState
          icon={<MessageSquare className="w-8 h-8" />}
          title="No conversations found"
          description={search || typeFilter !== 'ALL' ? 'Try a different search or filter' : 'Start logging your customer interactions'}
          action={!search && typeFilter === 'ALL' ? { label: 'Log Conversation', onClick: openCreate } : undefined}
        />
      ) : (
        <div className="space-y-3">
          {filteredConversations.map((conv: any) => (
            <div
              key={conv.id}
              className="card overflow-hidden group hover:shadow-card-lg transition-shadow"
            >
              <div className="p-4 cursor-pointer" onClick={() => setExpandedId(expandedId === conv.id ? null : conv.id)}>
                <div className="flex items-start gap-4">
                  <div className="p-2.5 rounded-xl bg-slate-100 text-slate-600 flex-shrink-0">
                    <ConversationIcon type={conv.type} className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-semibold text-slate-900">{conv.title}</h3>
                          {conv.sentiment && <SentimentBadge sentiment={conv.sentiment} score={conv.sentimentScore} />}
                        </div>
                        {conv.customer && (
                          <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500">
                            <Link
                              to={`/customers/${conv.customerId}`}
                              className="flex items-center gap-1.5 hover:text-brand-600 transition-colors"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Avatar
                                firstName={conv.customer.firstName}
                                lastName={conv.customer.lastName}
                                size="sm"
                              />
                              <span className="truncate max-w-[250px] font-medium">
                                {formatFullName(conv.customer.firstName, conv.customer.lastName)}
                                {conv.customer.company && ` • ${conv.customer.company}`}
                              </span>
                            </Link>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <span className="text-xs text-slate-400 whitespace-nowrap mr-2">
                          {formatRelativeDate(conv.occurredAt)}
                        </span>
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5">
                          <button
                            onClick={(e) => { e.stopPropagation(); handleAIAction('summarize', conv.id); }}
                            className="p-1.5 rounded-md hover:bg-brand-50 text-brand-600 transition-colors"
                            title="AI Summary"
                          >
                            <Sparkles className="w-4 h-4" />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleAIAction('email', conv.id); }}
                            className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 transition-colors"
                            title="Generate Email"
                          >
                            <Mail className="w-4 h-4" />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleAIAction('sentiment', conv.id); }}
                            className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 transition-colors"
                            title="Sentiment Analysis"
                          >
                            <MessageSquare className="w-4 h-4" />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); openEdit(conv); }}
                            className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); setDeleteConfirm(conv.id); }}
                            className="p-1.5 rounded-md hover:bg-danger-50 text-danger-500 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                    {conv.summary && (
                      <p className="mt-2 text-sm text-slate-600 bg-slate-50 rounded-lg p-3 border border-slate-100">
                        {conv.summary}
                      </p>
                    )}
                  </div>
                </div>
              </div>
              {expandedId === conv.id && (
                <div className="px-4 pb-4 border-t border-slate-100 pt-4 bg-slate-50/50">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Full Content</p>
                    <p className="text-xs text-slate-400">{formatDateTime(conv.occurredAt)}</p>
                  </div>
                  <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{conv.content}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingConv ? 'Edit Conversation' : 'Log Conversation'}
        description={editingConv ? 'Update conversation details' : 'Record a new customer interaction'}
        size="lg"
        footer={
          <div className="flex gap-2 justify-end">
            <button className="btn-secondary" onClick={() => setFormOpen(false)}>Cancel</button>
            <button
              className="btn-primary"
              onClick={handleSubmit(onSubmit)}
              disabled={isSubmitting || createMutation.isPending || updateMutation.isPending}
            >
              {editingConv ? 'Save Changes' : 'Save Conversation'}
            </button>
          </div>
        }
      >
        <form className="space-y-4">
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Conversation Type *</label>
              <select {...register('type')} className="input">
                <option value="EMAIL">Email</option>
                <option value="CALL">Phone Call</option>
                <option value="MEETING">Meeting</option>
                <option value="CHAT">Chat / Message</option>
              </select>
            </div>
            <div>
              <label className="label">Occurred On</label>
              <input type="date" {...register('occurredAt')} className="input" />
            </div>
          </div>

          <div>
            <label className="label">Title *</label>
            <input {...register('title')} className="input" placeholder="e.g. Discovery Call - Product Demo" />
            {errors.title && <p className="mt-1 text-xs text-danger-600">{(errors.title as any).message}</p>}
          </div>

          <div>
            <label className="label">Content / Notes *</label>
            <textarea
              {...register('content')}
              className="textarea min-h-[200px]"
              placeholder="Detailed notes about this conversation, what was discussed, decisions made, next steps..."
            />
            {errors.content && <p className="mt-1 text-xs text-danger-600">{(errors.content as any).message}</p>}
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={() => deleteConfirm && deleteMutation.mutate(deleteConfirm)}
        title="Delete Conversation"
        description="This action cannot be undone."
        confirmText="Delete Conversation"
      />

      <Modal
        open={!!aiResult}
        onClose={() => setAiResult(null)}
        title={aiResult?.title || ''}
        size="lg"
      >
        {aiResult?.data && (
          <div className="space-y-4">
            {aiResult.type === 'summary' && (
              <>
                <div className="p-4 rounded-xl bg-gradient-to-br from-brand-50 to-indigo-50 border border-brand-100">
                  <p className="text-sm text-slate-700 leading-relaxed">{aiResult.data.summary}</p>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Key Topics</h4>
                  <div className="flex flex-wrap gap-2">
                    {aiResult.data.keyTopics?.map((t: string, i: number) => (
                      <span key={i} className="px-3 py-1.5 rounded-full bg-slate-100 text-slate-700 text-xs font-medium">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Action Items</h4>
                  <ul className="space-y-1.5">
                    {aiResult.data.actionItems?.map((a: string, i: number) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                        <span className="w-5 h-5 rounded-full bg-brand-100 text-brand-700 inline-flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">{i + 1}</span>
                        {a}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Customer Mood</h4>
                  <p className="text-sm text-slate-700">{aiResult.data.customerMood}</p>
                </div>
              </>
            )}
            {aiResult.type === 'email' && (
              <>
                <div className="p-4 border border-slate-200 rounded-xl">
                  <div className="mb-3 pb-3 border-b border-slate-100">
                    <p className="text-xs text-slate-500 mb-1">Subject</p>
                    <p className="text-sm font-semibold text-slate-900">{aiResult.data.subject}</p>
                  </div>
                  <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                    {aiResult.data.greeting}
                    {'\n\n'}
                    {aiResult.data.body}
                    {'\n\n'}
                    {aiResult.data.closing}
                  </p>
                </div>
              </>
            )}
            {aiResult.type === 'sentiment' && (
              <>
                <div className="p-6 rounded-xl text-center border-2" style={{
                  backgroundColor: aiResult.data.sentiment === 'POSITIVE' ? '#f0fdf4' : aiResult.data.sentiment === 'NEGATIVE' ? '#fef2f2' : '#f8fafc',
                  borderColor: aiResult.data.sentiment === 'POSITIVE' ? '#bbf7d0' : aiResult.data.sentiment === 'NEGATIVE' ? '#fecaca' : '#e2e8f0'
                }}>
                  <SentimentBadge sentiment={aiResult.data.sentiment} score={aiResult.data.confidence} />
                  <p className="mt-3 text-sm text-slate-600">{aiResult.data.explanation}</p>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2">Key Points</h4>
                  <ul className="space-y-1.5">
                    {aiResult.data.keyPoints?.map((p: string, i: number) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                        <span className="text-slate-400">•</span>
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
