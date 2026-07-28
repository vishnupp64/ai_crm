import { cn } from '@/lib/utils';
import { Loader2, Search, Filter, Plus, Users, BarChart3, Target, Calendar, Mail, Phone, MessageSquare, Video } from 'lucide-react';

export function Spinner({ size = 'md', className }: { size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const sizeClasses = { sm: 'w-4 h-4', md: 'w-6 h-6', lg: 'w-8 h-8' };
  return <Loader2 className={cn('animate-spin text-brand-600', sizeClasses[size], className)} />;
}

export function LoadingScreen({ text = 'Loading...' }: { text?: string }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-3">
        <Spinner size="lg" />
        <p className="text-sm text-slate-500">{text}</p>
      </div>
    </div>
  );
}

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center text-center py-12 px-6', className)}>
      <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-4">
        {icon || <Users className="w-8 h-8" />}
      </div>
      <h3 className="text-base font-semibold text-slate-900 mb-1">{title}</h3>
      {description && (
        <p className="text-sm text-slate-500 max-w-sm mb-4">{description}</p>
      )}
      {action && (
        <button onClick={action.onClick} className="btn-primary">
          <Plus className="w-4 h-4 mr-1.5" />
          {action.label}
        </button>
      )}
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: string | number;
  change?: { value: number; positive?: boolean };
  icon?: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

export function StatCard({ label, value, change, icon, className, onClick }: StatCardProps) {
  return (
    <div
      className={cn('card p-5 hover:shadow-card-lg transition-shadow cursor-default', onClick && 'cursor-pointer', className)}
      onClick={onClick}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
          {change && (
            <p
              className={cn(
                'mt-2 text-xs font-medium flex items-center gap-1',
                change.positive ? 'text-success-600' : 'text-danger-600'
              )}
            >
              <span>{change.positive ? '↑' : '↓'}</span>
              {Math.abs(change.value)}% vs last month
            </p>
          )}
        </div>
        {icon && (
          <div className="w-11 h-11 rounded-xl bg-brand-50 flex items-center justify-center text-brand-600">
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function SearchInput({ value, onChange, placeholder = 'Search...', className }: SearchInputProps) {
  return (
    <div className={cn('relative', className)}>
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="input pl-9"
      />
    </div>
  );
}

export function ConversationIcon({ type, className }: { type: string; className?: string }) {
  const icons = {
    EMAIL: Mail,
    CALL: Phone,
    MEETING: Video,
    CHAT: MessageSquare,
  };
  const Icon = (icons as any)[type] || MessageSquare;
  return <Icon className={cn('w-4 h-4', className)} />;
}

export { Filter, Plus, Users, BarChart3, Target, Calendar };
