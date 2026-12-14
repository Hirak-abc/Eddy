import { useState } from 'react';
import { Settings, Bell, Shield, LogOut, Moon, AtSign } from 'lucide-react';
import { UsernameForm } from '@/components/customer/UsernameForm';
import { useUsername } from '@/hooks/useUsername';
import { Card, CardContent } from '@/components/ui/Card';
import { Switch } from '@/components/ui/Switch';
import { useColorMode } from '@/hooks/useColorMode';
import { useClerk } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { clearAuthFlowState } from '@/lib/authRedirect';

export const SettingsPage = () => {
  const { username, setUsername } = useUsername();
  const { signOut } = useClerk();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState(true);
  const { mode, setMode } = useColorMode();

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

  const toggleNotifications = () => {
    setNotifications((on) => {
      if (!on) toast.success('Notifications turned on');
      return !on;
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
          <Settings size={20} />
        </div>
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Settings</h1>
          <p className="text-sm text-slate-500">Manage your preferences</p>
        </div>
      </div>

      <div className="grid gap-4">
        <Card className="transition-shadow hover:shadow-md">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-brand-600">
              <AtSign size={22} />
            </div>
            <div className="flex-1 space-y-3">
              <div>
                <h3 className="font-bold text-slate-900">Username</h3>
                <p className="text-xs text-slate-500">
                  Shops see this on your reviews and coin redemptions
                </p>
              </div>
              {username !== undefined && (
                <UsernameForm
                  key={username ?? ''}
                  currentUsername={username ?? ''}
                  submitLabel="Update username"
                  onSaved={setUsername}
                  className="max-w-sm"
                />
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="transition-shadow hover:shadow-md">
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-100 text-brand-600">
              <Moon size={22} />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-slate-900">Dark mode</h3>
              <p className="text-xs text-slate-500">Easier on the eyes at night</p>
            </div>
            <Switch
              checked={mode === 'dark'}
              onChange={(on) => setMode(on ? 'dark' : 'light')}
              label="Dark mode"
            />
          </CardContent>
        </Card>

        <Card className="transition-shadow hover:shadow-md">
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-100 text-brand-600">
              <Bell size={22} />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-slate-900">Notifications</h3>
              <p className="text-xs text-slate-500">Updates about new rewards and offers</p>
            </div>
            <button
              role="switch"
              aria-checked={notifications}
              aria-label="Toggle notifications"
              onClick={toggleNotifications}
              className={cn(
                'relative h-7 w-12 shrink-0 rounded-full transition-colors',
                notifications ? 'bg-brand-600' : 'bg-slate-300'
              )}
            >
              <span
                className={cn(
                  'absolute top-1 h-5 w-5 rounded-full bg-[#fff] shadow transition-all',
                  notifications ? 'left-6' : 'left-1'
                )}
              />
            </button>
          </CardContent>
        </Card>

        <Card className="transition-shadow hover:shadow-md">
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
              <Shield size={22} />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-slate-900">Privacy</h3>
              <p className="text-xs text-slate-500">Control what data is shared with shops</p>
            </div>
            <span className="rounded-md bg-emerald-100 px-2 py-1 text-xs font-bold text-emerald-700">Protected</span>
          </CardContent>
        </Card>

        <Card className="border-red-200 bg-red-50 transition-shadow hover:shadow-md">
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-600">
              <LogOut size={22} />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-slate-900">Sign Out</h3>
              <p className="text-xs text-slate-500">Log out from your account</p>
            </div>
            <button
              onClick={handleSignOut}
              className="bg-red-600 px-4 py-2 text-sm font-bold text-white rounded-xl shadow-lg shadow-red-200 transition-transform hover:scale-105 hover:bg-red-700"
            >
              Log Out
            </button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
