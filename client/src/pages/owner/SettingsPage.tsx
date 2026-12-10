import { type ReactNode, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useClerk } from '@clerk/clerk-react';
import {
  CalendarClock,
  ChevronRight,
  LogOut,
  Moon,
  QrCode,
  Save,
} from 'lucide-react';
import { toast } from 'sonner';
import { BillingSection } from '@/components/owner/settings/BillingSection';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Panel } from '@/components/ui/Panel';
import { Switch } from '@/components/ui/Switch';
import { useColorMode } from '@/hooks/useColorMode';
import { useOwner } from '@/context/OwnerContext';
import { clearAuthFlowState } from '@/lib/authRedirect';
import { ROUTES } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { businessService, notifyBusinessProfileUpdated } from '@/services/business.service';

const Field = ({
  id,
  label,
  className,
  children,
}: {
  id: string;
  label: string;
  className?: string;
  children: ReactNode;
}) => (
  <div className={cn('space-y-1.5', className)}>
    <label htmlFor={id} className="text-xs font-medium text-slate-600">
      {label}
    </label>
    {children}
  </div>
);

export const SettingsPage = () => {
  const { signOut } = useClerk();
  const navigate = useNavigate();
  const { business, updateBusiness, toggleAutoPublish } = useOwner();

  const [businessName, setBusinessName] = useState(business?.name || '');
  const [phone, setPhone] = useState(business?.phone || '');
  const [address, setAddress] = useState(business?.address || business?.location || '');
  const [operatingHours, setOperatingHours] = useState(business?.hours || '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [autoPublishSaving, setAutoPublishSaving] = useState(false);
  const { mode, setMode } = useColorMode();

  // The saved shop can load after this page opens; show it once it arrives.
  useEffect(() => {
    if (!business.id) return;
    setBusinessName(business.name);
    setAddress(business.address || business.location || '');
  }, [business.id]);

  const handleProfileSave = async () => {
    if (!businessName.trim()) {
      toast.error('Business name is required');
      return;
    }
    setProfileSaving(true);
    const profile = await businessService.getMine();
    if (!profile.success) {
      toast.error(profile.error?.message ?? 'Could not load your saved shop profile.');
      setProfileSaving(false);
      return;
    }

    const details = {
      name: businessName.trim(),
      category: business.category,
      address: address.trim() || business.location,
    };
    const savedBusiness = profile.data
      ? await businessService.update(details)
      : await businessService.create(details);
    if (!savedBusiness.success || savedBusiness.data === null) {
      toast.error(savedBusiness.error?.message ?? 'Could not save your shop profile.');
      setProfileSaving(false);
      return;
    }

    updateBusiness({
      name: businessName.trim(),
      phone,
      address: details.address,
      location: details.address,
      hours: operatingHours,
    });
    notifyBusinessProfileUpdated();
    setProfileSaving(false);
    toast.success('Business profile saved and added to customer shop selection.');
  };

  const handleAutoPublish = async () => {
    const turningOn = !business.autoPublish;
    setAutoPublishSaving(true);
    const saved = await toggleAutoPublish(turningOn);
    setAutoPublishSaving(false);
    if (!saved) {
      toast.error('Could not change auto-publish. Try again.');
      return;
    }
    toast.success(
      turningOn
        ? 'Auto-publish on. New flyers will post 72 hours after they are generated.'
        : 'Auto-publish paused. New flyers will wait for you to publish or schedule them.',
    );
  };

  const handleSignOut = async () => {
    try {
      await signOut(() => {
        clearAuthFlowState();
        navigate('/');
      });
    } catch (error) {
      console.error('Sign out error:', error);
      navigate('/');
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      <header>
        <p className="text-xs font-bold uppercase tracking-wider text-brand-600">Settings</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Settings & Billing
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Your shop details, flyer publishing and subscription in one place.
        </p>
      </header>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-6 lg:col-span-2">
          <Panel
            title="Business profile"
            description="Shown to customers on your shop page and used in AI flyers."
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field id="settings-name" label="Business name">
                <Input
                  id="settings-name"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Your shop name"
                />
              </Field>
              <Field id="settings-phone" label="Phone number">
                <Input
                  id="settings-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 XXXXX XXXXX"
                />
              </Field>
              <Field id="settings-address" label="Address" className="sm:col-span-2">
                <Input
                  id="settings-address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Full shop address"
                />
              </Field>
              <Field id="settings-hours" label="Opening hours" className="sm:col-span-2">
                <Input
                  id="settings-hours"
                  value={operatingHours}
                  onChange={(e) => setOperatingHours(e.target.value)}
                  placeholder="e.g. 10:00 AM – 11:00 PM (Mon–Sun)"
                />
              </Field>
            </div>
            <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
              <Button onClick={() => void handleProfileSave()} disabled={profileSaving}>
                <Save size={16} />
                {profileSaving ? 'Saving…' : 'Save profile'}
              </Button>
            </div>
          </Panel>

          <Panel title="Flyer publishing" description="What happens after Eddy generates a flyer.">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <CalendarClock size={18} />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">Auto-publish after 72 hours</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                    {business.autoPublish
                      ? 'On: new flyers are scheduled to Facebook and Instagram 72 hours after generation. You can still edit, reschedule or publish them sooner.'
                      : 'Paused: new flyers wait in Flyer Studio until you publish or schedule them. Already scheduled flyers keep their time.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={business.autoPublish}
                aria-label="Auto-publish after 72 hours"
                disabled={autoPublishSaving}
                onClick={() => void handleAutoPublish()}
                className={cn(
                  'relative mt-1 h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-60',
                  business.autoPublish ? 'bg-brand-600' : 'bg-slate-300',
                )}
              >
                <span
                  className={cn(
                    'absolute left-1 top-1 h-4 w-4 rounded-full bg-[#fff] shadow transition-transform',
                    business.autoPublish ? 'translate-x-5' : 'translate-x-0',
                  )}
                />
              </button>
            </div>
          </Panel>
        </div>

        {/* Side column */}
        <div className="space-y-6">
          <BillingSection />

          <Panel title="Appearance">
            <div className="flex items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <Moon size={18} />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">Dark mode</p>
                  <p className="mt-0.5 text-xs text-slate-500">Saved on this device</p>
                </div>
              </div>
              <Switch
                checked={mode === 'dark'}
                onChange={(on) => setMode(on ? 'dark' : 'light')}
                label="Dark mode"
              />
            </div>
          </Panel>

          <Panel title="Account" bodyClassName="space-y-2">
            <Link
              to={ROUTES.OWNER_QR}
              className="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2.5 transition-colors hover:bg-slate-50"
            >
              <QrCode size={16} className="text-brand-600" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-ink">QR standee</span>
                <span className="block text-xs text-slate-500">Download the print file</span>
              </span>
              <ChevronRight size={16} className="text-slate-400" />
            </Link>
            <Button
              variant="outline"
              onClick={() => void handleSignOut()}
              className="w-full border-rose-200 text-rose-600 hover:bg-rose-50"
            >
              <LogOut size={16} /> Sign out
            </Button>
          </Panel>
        </div>
      </div>

    </div>
  );
};
