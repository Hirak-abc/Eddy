import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Check, Loader2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/hooks/useAuth';
import { ROUTES } from '@/lib/constants';
import { cn } from '@/lib/utils';
import {
  engagementService,
  type FollowSource,
  type FollowState,
} from '@/services/engagement.service';

interface FollowButtonProps {
  businessId: string;
  shopName: string;
  source: FollowSource;
  onChange?: (state: FollowState) => void;
  className?: string;
}

/** Follow/unfollow a shop. Signed-out visitors are sent to sign in first; owners see nothing. */
export const FollowButton = ({ businessId, shopName, source, onChange, className }: FollowButtonProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoaded, isSignedIn, userRole } = useAuth();
  const isCustomer = isSignedIn && userRole === 'CUSTOMER';
  const [following, setFollowing] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isCustomer) return;
    let cancelled = false;
    engagementService.getFollowState(businessId).then((response) => {
      if (cancelled) return;
      setFollowing(response.success && response.data ? response.data.following : false);
    });
    return () => {
      cancelled = true;
    };
  }, [businessId, isCustomer]);

  if (!isLoaded || (isSignedIn && userRole !== 'CUSTOMER')) return null;

  const handleClick = async () => {
    if (!isSignedIn) {
      navigate(`${ROUTES.SIGN_IN}?role=CUSTOMER`, {
        state: { from: `${location.pathname}${location.search}` },
      });
      return;
    }
    setBusy(true);
    const response = following
      ? await engagementService.unfollow(businessId)
      : await engagementService.follow(businessId, source);
    setBusy(false);
    if (!response.success || !response.data) {
      toast.error(response.error?.message ?? 'Could not update follow. Try again.');
      return;
    }
    setFollowing(response.data.following);
    onChange?.(response.data);
    if (response.data.following) toast.success(`Following ${shopName}. Their flyers will show in your feed.`);
  };

  const loading = busy || (isCustomer && following === null);

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      aria-pressed={Boolean(following)}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors disabled:opacity-60',
        following
          ? 'border border-brand-200 bg-white text-brand-700 hover:bg-brand-50'
          : 'bg-brand-600 text-white hover:bg-brand-700',
        className,
      )}
    >
      {loading ? (
        <Loader2 size={16} className="animate-spin" />
      ) : following ? (
        <Check size={16} />
      ) : (
        <Plus size={16} />
      )}
      {following ? 'Following' : `Follow ${shopName}`}
    </button>
  );
};
