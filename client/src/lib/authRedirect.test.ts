import { describe, expect, it } from 'vitest';
import { consumeAuthRedirect, rememberAuthRedirect, resolveAuthFlowRole } from './authRedirect';

describe('resolveAuthFlowRole', () => {
  it('prefers the explicitly requested role to stale session data', () => {
    expect(resolveAuthFlowRole('OWNER', 'CUSTOMER', true)).toBe('OWNER');
    expect(resolveAuthFlowRole('CUSTOMER', 'OWNER', true)).toBe('CUSTOMER');
  });

  it('uses a saved role only during a Clerk continuation', () => {
    expect(resolveAuthFlowRole(null, 'CUSTOMER', true)).toBe('CUSTOMER');
    expect(resolveAuthFlowRole(null, 'CUSTOMER', false)).toBe('OWNER');
  });

  it('defaults invalid or missing role values to owner', () => {
    expect(resolveAuthFlowRole('ADMIN', 'ADMIN', true)).toBe('OWNER');
  });
});

describe('consumeAuthRedirect', () => {
  const store = new Map<string, string>();
  globalThis.sessionStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  } as Storage;

  it('returns a customer to the shop page they tried to follow', () => {
    rememberAuthRedirect('/shop/abc123');
    expect(consumeAuthRedirect('CUSTOMER')).toBe('/shop/abc123');
  });

  it('does not send an owner to a customer or shop page', () => {
    rememberAuthRedirect('/shop/abc123');
    expect(consumeAuthRedirect('OWNER')).toBeNull();
  });
});
