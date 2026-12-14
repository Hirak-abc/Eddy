import { useState, type FormEvent } from 'react';
import { AtSign } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import { identityService, USERNAME_PATTERN } from '@/services/identity.service';

interface UsernameFormProps {
  /** The username already saved, if any. */
  currentUsername?: string;
  /** Pre-filled value for someone choosing for the first time. */
  suggestion?: string;
  submitLabel?: string;
  onSaved: (username: string) => void;
  className?: string;
}

/** Lets a customer pick or change their public @username. The server checks it is free. */
export const UsernameForm = ({
  currentUsername = '',
  suggestion = '',
  submitLabel = 'Save username',
  onSaved,
  className,
}: UsernameFormProps) => {
  const [value, setValue] = useState(currentUsername || suggestion);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const username = value.trim().toLowerCase();
  const unchanged = username === currentUsername;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!USERNAME_PATTERN.test(username)) {
      setError('Use 3–20 lowercase letters, numbers, dots or underscores.');
      return;
    }
    setSaving(true);
    setError(null);
    const response = await identityService.setUsername(username);
    setSaving(false);
    if (!response.success || !response.data) {
      setError(response.error?.message ?? 'Could not save your username. Please try again.');
      return;
    }
    toast.success(`You're @${response.data.username} on Eddy`);
    onSaved(response.data.username);
  };

  return (
    <form onSubmit={handleSubmit} className={cn('space-y-3', className)} noValidate>
      <label htmlFor="eddy-username" className="sr-only">
        Username
      </label>
      <div
        className={cn(
          'flex h-11 items-center gap-2 rounded-lg border bg-white px-3.5 transition-colors focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-500/15',
          error ? 'border-rose-300' : 'border-slate-200',
        )}
      >
        <AtSign size={16} className="shrink-0 text-slate-400" />
        <input
          id="eddy-username"
          value={value}
          onChange={(event) => {
            setValue(event.target.value.replace(/\s/g, '').toLowerCase());
            setError(null);
          }}
          maxLength={20}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="your_name"
          className="h-full min-w-0 flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          aria-invalid={Boolean(error)}
          aria-describedby="eddy-username-hint"
        />
      </div>
      <p
        id="eddy-username-hint"
        className={cn('text-xs', error ? 'text-rose-600' : 'text-slate-500')}
        role={error ? 'alert' : undefined}
      >
        {error ?? '3–20 characters: lowercase letters, numbers, dots or underscores.'}
      </p>
      <Button type="submit" disabled={saving || !username || unchanged} className="w-full">
        {saving ? 'Saving…' : submitLabel}
      </Button>
    </form>
  );
};
