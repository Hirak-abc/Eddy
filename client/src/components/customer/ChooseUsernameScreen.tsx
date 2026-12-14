import { useUser } from '@clerk/clerk-react';
import { Card, CardContent } from '@/components/ui/Card';
import { BrandMark } from '@/components/navigation/BrandMark';
import { UsernameForm } from './UsernameForm';

/** Suggests a handle from the Clerk profile; the customer can change it before saving. */
const suggestUsername = (raw: string | null | undefined) =>
  (raw ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9_.]/g, '')
    .slice(0, 20);

interface ChooseUsernameScreenProps {
  onSaved: (username: string) => void;
}

/** Shown once to customers who have not picked a username yet. */
export const ChooseUsernameScreen = ({ onSaved }: ChooseUsernameScreenProps) => {
  const { user } = useUser();
  const suggestion = suggestUsername(
    user?.username ?? user?.primaryEmailAddress?.emailAddress.split('@')[0],
  );

  return (
    <div className="mx-auto flex max-w-md flex-col items-center py-10">
      <Card className="w-full">
        <CardContent className="space-y-6 p-6 sm:p-8">
          <div className="space-y-3 text-center">
            <div className="flex justify-center">
              <BrandMark size="sm" showWordmark={false} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Pick your username</h1>
            <p className="text-sm text-slate-500">
              Shops see it when you review them or redeem coins. You can change it later in
              Settings.
            </p>
          </div>
          <UsernameForm
            key={suggestion}
            suggestion={suggestion.length >= 3 ? suggestion : ''}
            submitLabel="Continue"
            onSaved={onSaved}
          />
        </CardContent>
      </Card>
    </div>
  );
};
