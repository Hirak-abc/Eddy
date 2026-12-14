import { cn } from '@/lib/utils';

interface ShopAvatarProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/** Round navy badge with the shop's first letter, used where no shop photo is loaded. */
export const ShopAvatar = ({ name, size = 'md', className }: ShopAvatarProps) => (
  <span
    aria-hidden="true"
    className={cn(
      'flex shrink-0 items-center justify-center rounded-full bg-brand-700 font-bold text-white ring-2 ring-brand-100',
      size === 'sm' ? 'h-7 w-7 text-xs' : size === 'lg' ? 'h-14 w-14 text-lg' : 'h-9 w-9 text-sm',
      className,
    )}
  >
    {name.trim().charAt(0).toUpperCase() || '?'}
  </span>
);
