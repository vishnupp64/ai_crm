import { useQuery, useMutation, useQueryClient, UseMutationOptions, UseQueryOptions } from '@tanstack/react-query';
import api from '@/lib/api';
import {
  Customer,
  Conversation,
  Opportunity,
  Task,
  DashboardStats,
  PipelineStage,
  MonthlyRevenue,
  CustomerGrowth,
  SentimentDistribution,
  ApiResponse,
  SummaryResult,
  FollowUpEmailResult,
  SentimentResult,
  OpportunityPrediction,
  NextAction,
  CustomerProfileSummary,
} from '@/types';

type QueryOptions = UseQueryOptions<any, any, any, any>;

const handleResponse = (response: any) => response.data;

export function useCustomers(params?: any, options?: QueryOptions) {
  return useQuery({
    queryKey: ['customers', params],
    queryFn: async () => {
      const res = await api.get('/customers', { params });
      return handleResponse(res) as ApiResponse<Customer[]>;
    },
    ...(options as any),
  });
}

export function useCustomer(id: string, options?: QueryOptions) {
  return useQuery({
    queryKey: ['customer', id],
    queryFn: async () => {
      const res = await api.get(`/customers/${id}`);
      return handleResponse(res) as ApiResponse<Customer>;
    },
    enabled: !!id,
    ...(options as any),
  });
}

export function useCreateCustomer(options?: UseMutationOptions<any, any, any>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: Partial<Customer>) => {
      const res = await api.post('/customers', data);
      return handleResponse(res);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
    ...options,
  });
}

export function useUpdateCustomer(options?: UseMutationOptions<any, any, any>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Customer> }) => {
      const res = await api.put(`/customers/${id}`, data);
      return handleResponse(res);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      queryClient.invalidateQueries({ queryKey: ['customer', variables.id] });
    },
    ...options,
  });
}

export function useDeleteCustomer(options?: UseMutationOptions<any, any, any>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await api.delete(`/customers/${id}`);
      return handleResponse(res);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
    ...options,
  });
}

export function useConversations(params?: any, options?: QueryOptions) {
  return useQuery({
    queryKey: ['conversations', params],
    queryFn: async () => {
      const res = await api.get('/conversations', { params });
      return handleResponse(res) as ApiResponse<Conversation[]>;
    },
    ...(options as any),
  });
}

export function useConversation(id: string, options?: QueryOptions) {
  return useQuery({
    queryKey: ['conversation', id],
    queryFn: async () => {
      const res = await api.get(`/conversations/${id}`);
      return handleResponse(res) as ApiResponse<Conversation>;
    },
    enabled: !!id,
    ...(options as any),
  });
}

export function useCreateConversation(options?: UseMutationOptions<any, any, any>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const res = await api.post('/conversations', data);
      return handleResponse(res);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['customer'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    ...options,
  });
}

export function useUpdateConversation(options?: UseMutationOptions<any, any, any>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await api.put(`/conversations/${id}`, data);
      return handleResponse(res);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['conversation', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['customer'] });
    },
    ...options,
  });
}

export function useDeleteConversation(options?: UseMutationOptions<any, any, any>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await api.delete(`/conversations/${id}`);
      return handleResponse(res);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['customer'] });
    },
    ...options,
  });
}

export function useOpportunities(params?: any, options?: QueryOptions) {
  return useQuery({
    queryKey: ['opportunities', params],
    queryFn: async () => {
      const res = await api.get('/opportunities', { params });
      return handleResponse(res) as ApiResponse<Opportunity[]>;
    },
    ...(options as any),
  });
}

export function useOpportunity(id: string, options?: QueryOptions) {
  return useQuery({
    queryKey: ['opportunity', id],
    queryFn: async () => {
      const res = await api.get(`/opportunities/${id}`);
      return handleResponse(res) as ApiResponse<Opportunity>;
    },
    enabled: !!id,
    ...(options as any),
  });
}

export function useCreateOpportunity(options?: UseMutationOptions<any, any, any>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const res = await api.post('/opportunities', data);
      return handleResponse(res);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['opportunities'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['pipeline'] });
    },
    ...options,
  });
}

export function useUpdateOpportunity(options?: UseMutationOptions<any, any, any>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await api.put(`/opportunities/${id}`, data);
      return handleResponse(res);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['opportunities'] });
      queryClient.invalidateQueries({ queryKey: ['opportunity', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['customer'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['pipeline'] });
    },
    ...options,
  });
}

export function useDeleteOpportunity(options?: UseMutationOptions<any, any, any>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await api.delete(`/opportunities/${id}`);
      return handleResponse(res);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['opportunities'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['pipeline'] });
    },
    ...options,
  });
}

export function useTasks(params?: any, options?: QueryOptions) {
  return useQuery({
    queryKey: ['tasks', params],
    queryFn: async () => {
      const res = await api.get('/tasks', { params });
      return handleResponse(res) as ApiResponse<Task[]>;
    },
    ...(options as any),
  });
}

export function useTask(id: string, options?: QueryOptions) {
  return useQuery({
    queryKey: ['task', id],
    queryFn: async () => {
      const res = await api.get(`/tasks/${id}`);
      return handleResponse(res) as ApiResponse<Task>;
    },
    enabled: !!id,
    ...(options as any),
  });
}

export function useCreateTask(options?: UseMutationOptions<any, any, any>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: any) => {
      const res = await api.post('/tasks', data);
      return handleResponse(res);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    ...options,
  });
}

export function useUpdateTask(options?: UseMutationOptions<any, any, any>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await api.put(`/tasks/${id}`, data);
      return handleResponse(res);
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['task', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    ...options,
  });
}

export function useDeleteTask(options?: UseMutationOptions<any, any, any>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const res = await api.delete(`/tasks/${id}`);
      return handleResponse(res);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
    ...options,
  });
}

export function useDashboardStats(options?: QueryOptions) {
  return useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => {
      const res = await api.get('/dashboard/stats');
      return handleResponse(res) as ApiResponse<DashboardStats>;
    },
    ...(options as any),
  });
}

export function usePipelineData(options?: QueryOptions) {
  return useQuery({
    queryKey: ['pipeline'],
    queryFn: async () => {
      const res = await api.get('/dashboard/pipeline');
      return handleResponse(res) as ApiResponse<PipelineStage[]>;
    },
    ...(options as any),
  });
}

export function useMonthlyRevenue(options?: QueryOptions) {
  return useQuery({
    queryKey: ['monthlyRevenue'],
    queryFn: async () => {
      const res = await api.get('/dashboard/monthly-revenue');
      return handleResponse(res) as ApiResponse<MonthlyRevenue[]>;
    },
    ...(options as any),
  });
}

export function useCustomerGrowth(options?: QueryOptions) {
  return useQuery({
    queryKey: ['customerGrowth'],
    queryFn: async () => {
      const res = await api.get('/dashboard/customer-growth');
      return handleResponse(res) as ApiResponse<CustomerGrowth[]>;
    },
    ...(options as any),
  });
}

export function useSentimentDistribution(options?: QueryOptions) {
  return useQuery({
    queryKey: ['sentiment'],
    queryFn: async () => {
      const res = await api.get('/dashboard/sentiment');
      return handleResponse(res) as ApiResponse<SentimentDistribution>;
    },
    ...(options as any),
  });
}

export function useDealStatusBreakdown(options?: QueryOptions) {
  return useQuery({
    queryKey: ['dealStatus'],
    queryFn: async () => {
      const res = await api.get('/dashboard/deal-status');
      return handleResponse(res) as ApiResponse<PipelineStage[]>;
    },
    ...(options as any),
  });
}

export function useSummarizeConversation() {
  return useMutation({
    mutationFn: async (conversationId: string) => {
      const res = await api.post('/ai/summarize-conversation', { conversationId });
      return handleResponse(res) as ApiResponse<SummaryResult>;
    },
  });
}

export function useGenerateFollowUpEmail() {
  return useMutation({
    mutationFn: async (conversationId: string) => {
      const res = await api.post('/ai/generate-followup-email', { conversationId });
      return handleResponse(res) as ApiResponse<FollowUpEmailResult>;
    },
  });
}

export function useAnalyzeSentiment() {
  return useMutation({
    mutationFn: async (conversationId: string) => {
      const res = await api.post('/ai/analyze-sentiment', { conversationId });
      return handleResponse(res) as ApiResponse<SentimentResult>;
    },
  });
}

export function usePredictOpportunity() {
  return useMutation({
    mutationFn: async (opportunityId: string) => {
      const res = await api.post('/ai/predict-opportunity', { opportunityId });
      return handleResponse(res) as ApiResponse<OpportunityPrediction>;
    },
  });
}

export function useSuggestNextAction() {
  return useMutation({
    mutationFn: async (customerId: string) => {
      const res = await api.post('/ai/suggest-next-action', { customerId });
      return handleResponse(res) as ApiResponse<NextAction>;
    },
  });
}

export function useSummarizeCustomer() {
  return useMutation({
    mutationFn: async (customerId: string) => {
      const res = await api.post('/ai/summarize-customer', { customerId });
      return handleResponse(res) as ApiResponse<CustomerProfileSummary>;
    },
  });
}

export function useRunAllAIFunctions() {
  return useMutation({
    mutationFn: async (customerId: string) => {
      const res = await api.post('/ai/run-all', { customerId });
      return handleResponse(res);
    },
  });
}
