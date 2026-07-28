import { cn, getInitials } from '@/lib/utils';

interface AvatarProps {
  firstName?: string;
  lastName?: string;
  name?: string;
  src?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export function Avatar({ firstName = '', lastName = '', name, src, size = 'md', className }: AvatarProps) {
  const displayFirstName = name ? name.split(' ')[0] : firstName;
  const displayLastName = name ? name.split(' ').slice(1).join(' ') : lastName;
  const initials = getInitials(displayFirstName || 'U', displayLastName || '');

  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-xl',
  };

  return (
    <div
      className={cn(
        'relative inline-flex items-center justify-center rounded-full font-semibold text-white overflow-hidden bg-gradient-to-br bg-slate-400',
        sizeClasses[size],
        className
      )}
    >
      {src ? (
        <img src={src} alt={`${displayFirstName} ${displayLastName}`} className="w-full h-full object-cover" />
      ) : (
        <span className="bg-gradient-to-br from-brand-500 to-brand-700 w-full h-full flex items-center justify-center">
          {initials}
        </span>
      )}
    </div>
  );
}
