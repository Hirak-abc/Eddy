import { cn } from '@/lib/utils';

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  disabled?: boolean;
  className?: string;
}

/** On/off switch. The knob uses a fixed white so it stays visible in dark mode. */
export const Switch = ({ checked, onChange, label, disabled, className }: SwitchProps) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={cn(
      'relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-60',
      checked ? 'bg-brand-600' : 'bg-slate-300',
      className,
    )}
  >
    <span
      className={cn(
        'absolute left-1 top-1 h-4 w-4 rounded-full bg-[#fff] shadow transition-transform',
        checked ? 'translate-x-5' : 'translate-x-0',
      )}
    />
  </button>
);
