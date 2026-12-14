import { useCallback, useEffect, useState } from 'react';
import { useUser } from '@clerk/clerk-react';
import { identityService } from '@/services/identity.service';

/**
 * The signed-in customer's Eddy username, shared by every component that shows it.
 * `undefined` while loading or if it could not be loaded; `null` when none is set yet.
 */
type UsernameState = { userId: string; username: string | null };

let shared: UsernameState | null = null;
let inflight: Promise<void> | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

const load = (userId: string) => {
  if (inflight) return inflight;
  inflight = identityService
    .getMe()
    .then((response) => {
      if (response.success && response.data) {
        shared = { userId, username: response.data.username ?? null };
        notify();
      }
    })
    .catch(() => undefined)
    .finally(() => {
      inflight = null;
    });
  return inflight;
};

export const useUsername = () => {
  const { user } = useUser();
  const userId = user?.id;
  const [, rerender] = useState(0);

  useEffect(() => {
    const listener = () => rerender((count) => count + 1);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  useEffect(() => {
    if (userId && shared?.userId !== userId) void load(userId);
  }, [userId]);

  const setUsername = useCallback(
    (username: string) => {
      if (!userId) return;
      shared = { userId, username };
      notify();
    },
    [userId],
  );

  const username = userId && shared?.userId === userId ? shared.username : undefined;
  return { username, setUsername };
};
