export enum Role {
  USER = 'USER',
  ADMIN = 'ADMIN',
}

export enum ConversationType {
  EMAIL = 'EMAIL',
  CALL = 'CALL',
  MEETING = 'MEETING',
  CHAT = 'CHAT',
}

export enum SentimentType {
  POSITIVE = 'POSITIVE',
  NEUTRAL = 'NEUTRAL',
  NEGATIVE = 'NEGATIVE',
}

export enum OpportunityStage {
  LEAD = 'LEAD',
  QUALIFIED = 'QUALIFIED',
  PROPOSAL = 'PROPOSAL',
  NEGOTIATION = 'NEGOTIATION',
  WON = 'WON',
  LOST = 'LOST',
}

export enum TaskPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}

export enum TaskStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
}

export enum AISummaryType {
  CONVERSATION_SUMMARY = 'CONVERSATION_SUMMARY',
  FOLLOW_UP_EMAIL = 'FOLLOW_UP_EMAIL',
  SENTIMENT_ANALYSIS = 'SENTIMENT_ANALYSIS',
  OPPORTUNITY_PREDICTION = 'OPPORTUNITY_PREDICTION',
  NEXT_ACTION = 'NEXT_ACTION',
  CUSTOMER_SUMMARY = 'CUSTOMER_SUMMARY',
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  email?: string | null;
  phone?: string | null;
  company?: string | null;
  jobTitle?: string | null;
  website?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  zipCode?: string | null;
  country?: string | null;
  notes?: string | null;
  tags: string[];
  avatar?: string | null;
  createdAt: string;
  updatedAt: string;
  conversations?: Conversation[];
  opportunities?: Opportunity[];
  tasks?: Task[];
  aiSummaries?: AISummary[];
  _count?: {
    conversations: number;
    tasks: number;
  };
}

export interface Conversation {
  id: string;
  userId: string;
  customerId: string;
  type: ConversationType;
  title: string;
  content: string;
  summary?: string | null;
  sentiment?: SentimentType | null;
  sentimentScore?: number | null;
  occurredAt: string;
  createdAt: string;
  updatedAt: string;
  customer?: Pick<Customer, 'id' | 'firstName' | 'lastName' | 'company' | 'avatar'>;
}

export interface Opportunity {
  id: string;
  userId: string;
  customerId: string;
  title: string;
  description?: string | null;
  stage: OpportunityStage;
  value: number | string;
  probability?: number | null;
  expectedCloseDate?: string | null;
  closedAt?: string | null;
  aiPrediction?: string | null;
  createdAt: string;
  updatedAt: string;
  customer?: Pick<Customer, 'id' | 'firstName' | 'lastName' | 'company' | 'avatar'>;
}

export interface Task {
  id: string;
  userId: string;
  customerId?: string | null;
  opportunityId?: string | null;
  title: string;
  description?: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate?: string | null;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  customer?: Pick<Customer, 'id' | 'firstName' | 'lastName' | 'company' | 'avatar'> | null;
}

export interface AISummary {
  id: string;
  userId: string;
  customerId?: string | null;
  conversationId?: string | null;
  opportunityId?: string | null;
  type: AISummaryType;
  content: Record<string, any>;
  createdAt: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: Record<string, string[]>;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface DashboardStats {
  totalCustomers: number;
  activeOpportunities: number;
  wonRevenue: number;
  pipelineValue: number;
  tasksDueToday: number;
  tasksDueTodayList: Task[];
  recentConversations: Conversation[];
}

export interface PipelineStage {
  stage: OpportunityStage;
  count: number;
  totalValue: number;
}

export interface MonthlyRevenue {
  month: string;
  revenue: number;
}

export interface CustomerGrowth {
  month: string;
  newCustomers: number;
  totalCustomers: number;
}

export interface SentimentDistribution {
  positive: number;
  neutral: number;
  negative: number;
}

export interface SentimentResult {
  sentiment: SentimentType;
  confidence: number;
  explanation: string;
  keyPoints: string[];
}

export interface SummaryResult {
  summary: string;
  keyTopics: string[];
  actionItems: string[];
  customerMood: string;
}

export interface FollowUpEmailResult {
  subject: string;
  body: string;
  suggestedSendTime?: string;
  tone: string;
}

export interface OpportunityPrediction {
  probability: number;
  predictedStage: OpportunityStage;
  reasoning: string[];
  strengths: string[];
  risks: string[];
  recommendations: string[];
}

export interface NextAction {
  action: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  description: string;
  deadline?: string;
  suggestedTemplate?: string;
}

export interface CustomerProfileSummary {
  overview: string;
  customerTier: string;
  healthScore: number;
  keyInsights: string[];
  painPoints: string[];
  opportunities: string[];
  nextSteps: string[];
  totalEngagement: number;
}
