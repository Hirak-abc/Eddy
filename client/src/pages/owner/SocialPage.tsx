import { useState, type ReactNode } from 'react';
import { Facebook, Instagram, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { useOwner } from '@/context/OwnerContext';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

type Platform = 'instagram' | 'facebook';

interface AccountCardProps {
  title: string;
  icon: ReactNode;
  iconClassName: string;
  connected: boolean;
  managed: boolean;
  /** Accounts set up on the server can't be disconnected from here. */
  locked: boolean;
  accountLabel: string;
  accountName?: string;
  autoPublish: boolean;
  connecting: boolean;
  onToggleConnection: () => void;
  onToggleAutoPublish: (value: boolean) => void;
  children?: ReactNode;
}

const AccountCard = ({
  title,
  icon,
  iconClassName,
  connected,
  managed,
  locked,
  accountLabel,
  accountName,
  autoPublish,
  connecting,
  onToggleConnection,
  onToggleAutoPublish,
  children,
}: AccountCardProps) => (
  <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5">
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <span className={cn('flex h-11 w-11 items-center justify-center rounded-xl text-white', iconClassName)}>
          {icon}
        </span>
        <h3 className="text-base font-bold text-slate-900">{title}</h3>
      </div>
      <span
        className={cn(
          'rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
          connected
            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
            : 'border-slate-200 bg-slate-100 text-slate-500',
        )}
      >
        {managed ? 'Managed by Eddy' : connected ? 'Connected' : 'Not connected'}
      </span>
    </div>

    {connected ? (
      <>
        <div className="rounded-xl bg-slate-50 px-4 py-3">
          <p className="text-[11px] font-semibold uppercase text-slate-400">{accountLabel}</p>
          <p className="truncate text-sm font-bold text-slate-900">{accountName || '—'}</p>
        </div>
        {children}
        {!managed && (
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 px-4 py-3">
            <span>
              <span className="block text-sm font-semibold text-slate-900">Post flyers here</span>
              <span className="block text-xs text-slate-500">Include this account when flyers auto-publish</span>
            </span>
            <input
              type="checkbox"
              checked={autoPublish}
              onChange={(event) => onToggleAutoPublish(event.target.checked)}
              className="h-4 w-4 cursor-pointer accent-brand-600"
            />
          </label>
        )}
      </>
    ) : (
      <p className="rounded-xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
        Connect this account to post your flyers to it.
      </p>
    )}

    {!managed && !locked && (
      <Button
        onClick={onToggleConnection}
        disabled={connecting}
        variant={connected ? 'outline' : 'default'}
        className={cn('mt-auto w-full', connected && 'border-rose-200 text-rose-700 hover:bg-rose-50')}
      >
        {connecting ? 'Connecting…' : connected ? `Disconnect ${title}` : `Connect ${title}`}
      </Button>
    )}
  </div>
);

export const SocialPage = () => {
  const {
    socialAccounts,
    socialFacebookPages,
    toggleSocialConnection,
    selectFacebookPage,
    updateSocialAutoPublish,
    business,
    toggleAutoPublish,
  } = useOwner();
  const [connecting, setConnecting] = useState<Platform | null>(null);
  const [selectingPage, setSelectingPage] = useState(false);
  const [savingAutoPublish, setSavingAutoPublish] = useState(false);
  const { instagram, facebook } = socialAccounts;
  const isManaged = Boolean(instagram.managed || facebook.managed);

  const handleToggleConnection = async (platform: Platform) => {
    const wasConnected = socialAccounts[platform].connected;
    setConnecting(platform);
    try {
      await toggleSocialConnection(platform);
      if (wasConnected) toast.info(`${platform === 'instagram' ? 'Instagram' : 'Facebook'} disconnected.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update the connection.');
    } finally {
      setConnecting(null);
    }
  };

  const handleAccountAutoPublish = (platform: Platform, value: boolean) => {
    updateSocialAutoPublish(platform, value);
    toast.success(`${platform === 'instagram' ? 'Instagram' : 'Facebook'} ${value ? 'included in' : 'removed from'} auto-publish.`);
  };

  const handleSelectPage = async (accountId: string) => {
    setSelectingPage(true);
    try {
      await selectFacebookPage(accountId);
      toast.success('Facebook Page selected.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not select the Facebook Page.');
    } finally {
      setSelectingPage(false);
    }
  };

  const handleAutoPublish = async (value: boolean) => {
    setSavingAutoPublish(true);
    try {
      const saved = await toggleAutoPublish(value);
      if (saved) toast.success(value ? 'Auto-publish turned on.' : 'Auto-publish paused.');
      else toast.error('Could not update auto-publish. Try again.');
    } finally {
      setSavingAutoPublish(false);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Social Media</h1>
        <p className="mt-1 text-sm text-slate-500">Where your flyers are posted on Instagram and Facebook.</p>
      </div>

      {isManaged && (
        <div className="flex items-start gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white">
            <Lock size={16} />
          </span>
          <div>
            <p className="text-sm font-bold text-brand-950">Managed by Eddy</p>
            <p className="mt-0.5 text-xs leading-relaxed text-brand-900/80">
              Your flyers are posted to Eddy&apos;s official Facebook Page and Instagram account. These are set up for
              you and can&apos;t be changed.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <AccountCard
          title="Instagram"
          icon={<Instagram size={22} />}
          iconClassName="bg-gradient-to-tr from-amber-500 via-rose-500 to-fuchsia-600"
          connected={instagram.connected}
          managed={Boolean(instagram.managed)}
          locked={Boolean(instagram.id?.startsWith('env:'))}
          accountLabel="Account"
          accountName={instagram.username}
          autoPublish={instagram.autoPublish}
          connecting={connecting === 'instagram'}
          onToggleConnection={() => void handleToggleConnection('instagram')}
          onToggleAutoPublish={(value) => handleAccountAutoPublish('instagram', value)}
        />

        <AccountCard
          title="Facebook"
          icon={<Facebook size={22} />}
          iconClassName="bg-[#1877F2]"
          connected={facebook.connected}
          managed={Boolean(facebook.managed)}
          locked={Boolean(facebook.id?.startsWith('env:'))}
          accountLabel="Page"
          accountName={facebook.pageName}
          autoPublish={facebook.autoPublish}
          connecting={connecting === 'facebook'}
          onToggleConnection={() => void handleToggleConnection('facebook')}
          onToggleAutoPublish={(value) => handleAccountAutoPublish('facebook', value)}
        >
          {socialFacebookPages.length > 1 && !facebook.managed && (
            <div className="space-y-1.5">
              <label htmlFor="facebook-page-selection" className="block text-xs font-semibold text-slate-700">
                Page used for posting
              </label>
              <select
                id="facebook-page-selection"
                value={facebook.id ?? ''}
                disabled={selectingPage}
                onChange={(event) => void handleSelectPage(event.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
              >
                {socialFacebookPages.map((page) => (
                  <option key={page.id} value={page.id}>
                    {page.name || page.username || 'Facebook Page'}
                  </option>
                ))}
              </select>
            </div>
          )}
        </AccountCard>
      </div>

      <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <span>
          <span className="block text-base font-bold text-slate-900">Auto-publish after 72 hours</span>
          <span className="mt-0.5 block text-sm text-slate-500">
            Automatic flyers are posted 72 hours after they&apos;re generated, unless you edit or publish them first.
          </span>
        </span>
        <input
          type="checkbox"
          checked={business.autoPublish}
          disabled={savingAutoPublish}
          onChange={(event) => void handleAutoPublish(event.target.checked)}
          className="h-5 w-5 shrink-0 cursor-pointer accent-brand-600"
          aria-label="Auto-publish after 72 hours"
        />
      </label>
    </div>
  );
};
