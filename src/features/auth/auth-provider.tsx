import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { ApiError, session } from '@/api/client';
import { api } from '@/api/endpoints';
import type { Session } from '@/api/types';
import {
  AuthContext,
  meKey,
  type AuthContextValue,
  type AuthStatus,
} from './auth-context';

/**
 * Holds the session. The access token lives in localStorage; who it belongs to
 * (and their remaining quota) comes from `GET /auth/me`.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState(() => session.token);

  const me = useQuery({
    queryKey: meKey(token),
    queryFn: api.auth.me,
    enabled: !!token,
    retry: false,
    staleTime: 30_000,
  });

  const signOut = useCallback(() => {
    session.set(null);
    setToken(null);
    queryClient.clear();
    window.google?.accounts.id.disableAutoSelect();
  }, [queryClient]);

  const signIn = useCallback(
    ({ accessToken, user }: Session) => {
      queryClient.clear();
      session.set(accessToken);
      queryClient.setQueryData(meKey(accessToken), {
        user,
        quota: null,
      });
      setToken(accessToken);
      void queryClient.invalidateQueries({ queryKey: meKey(accessToken) });
    },
    [queryClient],
  );

  // Any request rejected with 401 means the session is gone.
  useEffect(() => {
    session.onUnauthorized = signOut;
    return () => {
      session.onUnauthorized = null;
    };
  }, [signOut]);

  const unreachable =
    me.isError && me.error instanceof ApiError && me.error.status === 0;

  const status: AuthStatus = !token
    ? 'signed-out'
    : me.data
      ? 'signed-in'
      : unreachable
        ? 'error'
        : me.isError
          ? 'signed-out'
          : 'loading';

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user: me.data?.user ?? null,
      quota: me.data?.quota ?? null,
      error: me.error,
      signIn,
      signOut,
      retry: () => void me.refetch(),
    }),
    [status, me, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
