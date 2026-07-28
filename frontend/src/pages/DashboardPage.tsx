import { Users, Target, TrendingUp, CheckSquare, Sparkles, Calendar } from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts';
import {
  useDashboardStats,
  useMonthlyRevenue,
  useCustomerGrowth,
  useSentimentDistribution,
  useDealStatusBreakdown,
} from '@/hooks/useApi';
import { LoadingScreen, StatCard, EmptyState, ConversationIcon } from '@/components/ui';
import { Avatar } from '@/components/ui/Avatar';
import { StageBadge, SentimentBadge, PriorityBadge } from '@/components/ui/Badge';
import { cn, formatCurrency, formatCompactCurrency, formatRelativeDate, formatFullName } from '@/lib/utils';
import { Link } from 'react-router-dom';

const PIE_COLORS = ['#22c55e', '#64748b', '#ef4444'];
const STAGE_COLORS: Record<string, string> = {
  LEAD: '#64748b',
  QUALIFIED: '#3b82f6',
  PROPOSAL: '#f59e0b',
  NEGOTIATION: '#6366f1',
  WON: '#22c55e',
  LOST: '#ef4444',
};

export default function DashboardPage() {
  const { data: dashboard, isLoading: dashboardLoading } = useDashboardStats();
  const { data: monthlyRevenue, isLoading: revenueLoading } = useMonthlyRevenue();
  const { data: customerGrowth, isLoading: growthLoading } = useCustomerGrowth();
  const { data: sentiment, isLoading: sentimentLoading } = useSentimentDistribution();
  const { data: dealStatus, isLoading: dealStatusLoading } = useDealStatusBreakdown();

  if (dashboardLoading || revenueLoading || growthLoading || sentimentLoading || dealStatusLoading) {
    return <LoadingScreen text="Loading dashboard..." />;
  }

  const stats = dashboard?.data?.stats || {
    totalCustomers: 0,
    activeOpportunities: 0,
    totalWonRevenue: 0,
    totalPipelineValue: 0,
    conversationsCount: 0,
    wonDealsCount: 0,
    newCustomersThisMonth: 0,
  };

  const tasksDueToday = dashboard?.data?.tasksDueToday || [];
  const recentConversations = dashboard?.data?.recentConversations || [];

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">Here's an overview of your sales performance</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          label="Total Customers"
          value={stats.totalCustomers}
          change={{ value: Math.min(25, stats.newCustomersThisMonth), positive: true }}
          icon={<Users className="w-5 h-5" />}
        />
        <StatCard
          label="Active Opportunities"
          value={stats.activeOpportunities}
          icon={<Target className="w-5 h-5" />}
        />
        <StatCard
          label="Won Revenue"
          value={formatCompactCurrency(stats.totalWonRevenue)}
          change={{ value: 18, positive: true }}
          icon={<TrendingUp className="w-5 h-5" />}
        />
        <StatCard
          label="Pipeline Value"
          value={formatCompactCurrency(stats.totalPipelineValue)}
          icon={<Sparkles className="w-5 h-5" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Monthly Revenue</h3>
              <p className="text-xs text-slate-500">Last 12 months</p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyRevenue?.data || []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="monthAbbr" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v / 1000}k`} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                  }}
                  formatter={(value: number) => [formatCurrency(value), 'Revenue']}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#3b82f6"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorRevenue)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <div className="mb-6">
            <h3 className="text-base font-semibold text-slate-900">Customer Growth</h3>
            <p className="text-xs text-slate-500">New customers per month</p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={customerGrowth?.data || []} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="monthAbbr" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                  }}
                />
                <Bar dataKey="newCustomers" fill="#22c55e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card p-6">
          <div className="mb-6">
            <h3 className="text-base font-semibold text-slate-900">Deal Status</h3>
            <p className="text-xs text-slate-500">Pipeline breakdown</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={dealStatus?.data?.filter((d: any) => d.count > 0) || []}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={2}
                  dataKey="count"
                  nameKey="stage"
                >
                  {(dealStatus?.data || []).map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={STAGE_COLORS[entry.stage] || STAGE_COLORS.LEAD} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                  }}
                  formatter={(value: number, name: string) => [`${value} deals`, name]}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2">
            {(dealStatus?.data || []).filter((d: any) => d.count > 0).map((stage: any) => (
              <div key={stage.stage} className="flex items-center gap-2 text-xs">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: STAGE_COLORS[stage.stage] }} />
                <span className="text-slate-600">{stage.stage.charAt(0) + stage.stage.slice(1).toLowerCase()}</span>
                <span className="ml-auto font-medium text-slate-900">{stage.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-6">
          <div className="mb-6">
            <h3 className="text-base font-semibold text-slate-900">Sentiment Analysis</h3>
            <p className="text-xs text-slate-500">Conversation tone distribution</p>
          </div>
          <div className="h-64 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={[
                    { name: 'Positive', value: sentiment?.data?.positive || 0 },
                    { name: 'Neutral', value: sentiment?.data?.neutral || 0 },
                    { name: 'Negative', value: sentiment?.data?.negative || 0 },
                  ].filter((d) => d.value > 0)}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                  dataKey="value"
                >
                  <Cell fill={PIE_COLORS[0]} />
                  <Cell fill={PIE_COLORS[1]} />
                  <Cell fill={PIE_COLORS[2]} />
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2 mt-2">
            {[
              { name: 'Positive', pct: sentiment?.data?.positivePct || 0, count: sentiment?.data?.positive || 0, color: PIE_COLORS[0] },
              { name: 'Neutral', pct: sentiment?.data?.neutralPct || 0, count: sentiment?.data?.neutral || 0, color: PIE_COLORS[1] },
              { name: 'Negative', pct: sentiment?.data?.negativePct || 0, count: sentiment?.data?.negative || 0, color: PIE_COLORS[2] },
            ].map((item) => (
              <div key={item.name}>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-600">{item.name}</span>
                  <span className="font-medium text-slate-900">{item.count} ({item.pct}%)</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${item.pct}%`, backgroundColor: item.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-brand-600" />
                Tasks Due Today
              </h3>
              <p className="text-xs text-slate-500">{tasksDueToday.length} task{tasksDueToday.length !== 1 ? 's' : ''} pending</p>
            </div>
            <Link to="/tasks" className="text-xs font-medium text-brand-600 hover:text-brand-700">
              View all
            </Link>
          </div>
          <div className="space-y-2 max-h-72 overflow-y-auto scrollbar-thin -mx-2 px-2">
            {tasksDueToday.length === 0 ? (
              <EmptyState
                title="No tasks due today"
                description="Enjoy your day off or create a new follow-up task"
                className="py-8"
              />
            ) : (
              tasksDueToday.map((task: any) => (
                <Link
                  key={task.id}
                  to={task.customerId ? `/customers/${task.customerId}` : '/tasks'}
                  className="block p-3 rounded-xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100"
                >
                  <div className="flex items-start gap-3">
                    <div className={cn(
                      'mt-0.5 w-4 h-4 rounded border-2 flex-shrink-0',
                      task.priority === 'HIGH' ? 'border-danger-500' : task.priority === 'MEDIUM' ? 'border-warning-500' : 'border-slate-300'
                    )} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-slate-900 truncate">{task.title}</p>
                        <PriorityBadge priority={task.priority} />
                      </div>
                      {task.customer && (
                        <p className="mt-0.5 text-xs text-slate-500 truncate">
                          {formatFullName(task.customer.firstName, task.customer.lastName)}
                          {task.customer.company && ` • ${task.customer.company}`}
                        </p>
                      )}
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Recent Conversations</h3>
              <p className="text-xs text-slate-500">Latest customer interactions</p>
            </div>
            <Link to="/conversations" className="text-xs font-medium text-brand-600 hover:text-brand-700">
              View all
            </Link>
          </div>
          <div className="space-y-2 max-h-96 overflow-y-auto scrollbar-thin -mx-2 px-2">
            {recentConversations.length === 0 ? (
              <EmptyState title="No conversations yet" description="Start logging customer interactions" />
            ) : (
              recentConversations.map((conv: any) => (
                <Link
                  key={conv.id}
                  to={`/customers/${conv.customerId}`}
                  className="block p-3 rounded-xl hover:bg-slate-50 transition-colors border border-transparent hover:border-slate-100"
                >
                  <div className="flex items-start gap-3">
                    <Avatar
                      firstName={conv.customer?.firstName}
                      lastName={conv.customer?.lastName}
                      src={conv.customer?.avatar}
                      size="md"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <div className="p-1.5 rounded-lg bg-slate-100 text-slate-600">
                              <ConversationIcon type={conv.type} />
                            </div>
                            <p className="text-sm font-medium text-slate-900 truncate">{conv.title}</p>
                          </div>
                          <p className="mt-1 text-xs text-slate-500 ml-9">
                            {conv.customer ? formatFullName(conv.customer.firstName, conv.customer.lastName) : 'Unknown'}
                            {conv.customer?.company && ` • ${conv.customer.company}`}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {conv.sentiment && <SentimentBadge sentiment={conv.sentiment} score={conv.sentimentScore} />}
                          <span className="text-xs text-slate-400 whitespace-nowrap">
                            {formatRelativeDate(conv.occurredAt)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        <div className="card p-6">
          <div className="mb-6">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900">AI Insights</h3>
                <p className="text-xs text-slate-500">Smart suggestions powered by Gemini AI</p>
              </div>
            </div>
          </div>
          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-gradient-to-br from-success-50 to-emerald-50 border border-success-100">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-white shadow-sm flex items-center justify-center text-success-600 flex-shrink-0">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">Pipeline is looking strong</p>
                  <p className="mt-1 text-xs text-slate-600">
                    You have {stats.activeOpportunities} active opportunities worth {formatCompactCurrency(stats.totalPipelineValue)} in your pipeline. Focus on the deals in Negotiation stage to close this quarter.
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-gradient-to-br from-warning-50 to-amber-50 border border-warning-100">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-white shadow-sm flex items-center justify-center text-warning-600 flex-shrink-0">
                  <CheckSquare className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{tasksDueToday.length} tasks due today</p>
                  <p className="mt-1 text-xs text-slate-600">
                    {tasksDueToday.length > 0
                      ? `Don't forget to follow up on your ${tasksDueToday.length} pending task${tasksDueToday.length > 1 ? 's' : ''}. Customers you follow up with consistently convert 3x better.`
                      : 'Great job staying on top of things! Consider creating follow-up tasks for your top prospects.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-gradient-to-br from-brand-50 to-blue-50 border border-brand-100">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-white shadow-sm flex items-center justify-center text-brand-600 flex-shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">Strong customer acquisition</p>
                  <p className="mt-1 text-xs text-slate-600">
                    You've acquired {stats.newCustomersThisMonth} new customer{stats.newCustomersThisMonth !== 1 ? 's' : ''} this month. That's a solid growth trajectory!
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
