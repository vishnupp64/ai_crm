import { cn } from '@/lib/utils';

type BadgeVariant = 'primary' | 'success' | 'warning' | 'danger' | 'slate';

interface BadgeProps {
  variant?: BadgeVariant;
  className?: string;
  children: React.ReactNode;
}

export function Badge({ variant = 'slate', className, children }: BadgeProps) {
  const variantClasses: Record<BadgeVariant, string> = {
    primary: 'badge-soft-primary',
    success: 'badge-soft-success',
    warning: 'badge-soft-warning',
    danger: 'badge-soft-danger',
    slate: 'badge-soft-slate',
  };

  return <span className={cn(variantClasses[variant], className)}>{children}</span>;
}

interface StageBadgeProps {
  stage: 'LEAD' | 'QUALIFIED' | 'PROPOSAL' | 'NEGOTIATION' | 'WON' | 'LOST';
  className?: string;
}

const stageStyles: Record<string, { variant: BadgeVariant; label: string }> = {
  LEAD: { variant: 'slate', label: 'Lead' },
  QUALIFIED: { variant: 'primary', label: 'Qualified' },
  PROPOSAL: { variant: 'warning', label: 'Proposal' },
  NEGOTIATION: { variant: 'primary', label: 'Negotiation' },
  WON: { variant: 'success', label: 'Won' },
  LOST: { variant: 'danger', label: 'Lost' },
};

export function StageBadge({ stage, className }: StageBadgeProps) {
  const style = stageStyles[stage] || stageStyles.LEAD;
  return (
    <Badge variant={style.variant} className={className}>
      {style.label}
    </Badge>
  );
}

interface SentimentBadgeProps {
  sentiment?: 'POSITIVE' | 'NEUTRAL' | 'NEGATIVE' | null;
  score?: number | null;
  className?: string;
}

export function SentimentBadge({ sentiment, score, className }: SentimentBadgeProps) {
  if (!sentiment) {
    return <Badge variant="slate" className={className}>Not Analyzed</Badge>;
  }

  const styles = {
    POSITIVE: { variant: 'success' as BadgeVariant, label: 'Positive' },
    NEUTRAL: { variant: 'slate' as BadgeVariant, label: 'Neutral' },
    NEGATIVE: { variant: 'danger' as BadgeVariant, label: 'Negative' },
  };

  const style = styles[sentiment];
  const displayScore = score ? ` ${Math.round(score * 100)}%` : '';

  return (
    <Badge variant={style.variant} className={className}>
      {style.label}{displayScore}
    </Badge>
  );
}

interface PriorityBadgeProps {
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  className?: string;
}

const priorityStyles: Record<string, { variant: BadgeVariant; label: string }> = {
  LOW: { variant: 'slate', label: 'Low' },
  MEDIUM: { variant: 'warning', label: 'Medium' },
  HIGH: { variant: 'danger', label: 'High' },
};

export function PriorityBadge({ priority, className }: PriorityBadgeProps) {
  const style = priorityStyles[priority] || priorityStyles.LOW;
  return (
    <Badge variant={style.variant} className={className}>
      {style.label}
    </Badge>
  );
}

interface StatusBadgeProps {
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
  className?: string;
}

const statusStyles: Record<string, { variant: BadgeVariant; label: string }> = {
  PENDING: { variant: 'slate', label: 'Pending' },
  IN_PROGRESS: { variant: 'warning', label: 'In Progress' },
  COMPLETED: { variant: 'success', label: 'Completed' },
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const style = statusStyles[status] || statusStyles.PENDING;
  return (
    <Badge variant={style.variant} className={className}>
      {style.label}
    </Badge>
  );
}
