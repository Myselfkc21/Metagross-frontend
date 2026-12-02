import { createContext } from 'react';
import type { Quota, Session, User } from '@/api/types';

export type AuthStatus = 'loading' | 'signed-in' | 'signed-out' | 'error';

export interface AuthContextValue {
  status: AuthStatus;
  user: User | null;
  quota: Quota | null;
  error: unknown;
  signIn: (session: Session) => void;
  signOut: () => void;
  retry: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export const meKey = (token: string | null) => ['me', token] as const;
