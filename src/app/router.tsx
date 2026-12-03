import { createBrowserRouter, Navigate } from 'react-router-dom';
import { DashboardPage } from '@/features/dashboard/dashboard-page';
import { LoginPage } from '@/features/auth/login-page';
import { RequireAuth } from '@/features/auth/require-auth';
import { ExecutionsPage } from '@/features/executions/pages/executions-page';
import { WorkflowsPage } from '@/features/workflows/pages/workflows-page';
import { Spinner } from '@/components/ui/states';
import { AppShell } from './layout/app-shell';
import { LegacyRedirect } from './legacy-redirect';
import { NotFoundPage, RouteErrorPage } from './route-error';

export const router = createBrowserRouter([
  {
    path: 'login',
    element: <LoginPage />,
    errorElement: <RouteErrorPage />,
  },
  {
    element: <RequireAuth />,
    errorElement: <RouteErrorPage />,
    // Shown while a lazily loaded page is fetched on first load.
    hydrateFallbackElement: <Spinner className="min-h-screen" />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: 'workflows', element: <WorkflowsPage /> },
          // The canvas pages pull in React Flow, so they load on demand.
          {
            path: 'workflows/:id',
            lazy: () =>
              import('@/features/workflows/pages/workflow-editor-page').then(
                (m) => ({ Component: m.WorkflowEditorPage }),
              ),
          },
          { path: 'executions', element: <ExecutionsPage /> },
          {
            path: 'autopilot',
            lazy: () =>
              import('@/features/autopilot/pages/autopilot-page').then((m) => ({
                Component: m.AutopilotPage,
              })),
          },
          {
            path: 'autopilot/:id',
            lazy: () =>
              import('@/features/autopilot/pages/improvement-page').then(
                (m) => ({ Component: m.ImprovementPage }),
              ),
          },
          {
            path: 'analytics',
            lazy: () =>
              import('@/features/analytics/analytics-page').then((m) => ({
                Component: m.AnalyticsPage,
              })),
          },
          {
            path: 'executions/:id',
            lazy: () =>
              import('@/features/executions/pages/execution-detail-page').then(
                (m) => ({ Component: m.ExecutionDetailPage }),
              ),
          },
          { path: 'home', element: <Navigate to="/" replace /> },
          {
            path: 'workflow/:id',
            element: <LegacyRedirect to={(id) => `/workflows/${id}`} />,
          },
          {
            path: 'execution/:id',
            element: <LegacyRedirect to={(id) => `/executions/${id}`} />,
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
