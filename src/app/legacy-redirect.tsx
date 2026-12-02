import { Navigate, useParams } from 'react-router-dom';

/** Keeps links shared from earlier versions of the app working. */
export function LegacyRedirect({ to }: { to: (id: string) => string }) {
  const { id = '' } = useParams();
  return <Navigate to={to(id)} replace />;
}
