import { WifiOff } from 'lucide-react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { EmptyState, Spinner } from '@/components/ui/states';
import { useAuth } from './use-auth';

/** Renders child routes for signed-in users; sends everyone else to /login. */
export function RequireAuth() {
  const { status, retry } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <Spinner className="min-h-screen" />;
  if (status === 'error') {
    return (
      <EmptyState
        className="min-h-screen"
        icon={WifiOff}
        title="Can’t reach Metagross"
        description="The API isn’t responding. Check your connection and try again."
        action={
          <Button variant="primary" onClick={retry}>
            Try again
          </Button>
        }
      />
    );
  }
  if (status === 'signed-out') {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <Outlet />;
}
