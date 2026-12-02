import { useMutation, useQuery } from '@tanstack/react-query';
import {
  Activity,
  BarChart3,
  Hand,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { Navigate, useLocation, type Location } from 'react-router-dom';
import { toast } from 'sonner';
import { errorMessage } from '@/api/client';
import { api } from '@/api/endpoints';
import { LogoMark } from '@/app/layout/logo';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/states';
import { GoogleButton } from './google-button';
import { useAuth } from './use-auth';

const FEATURES: Array<{ icon: LucideIcon; title: string; text: string }> = [
  {
    icon: Sparkles,
    title: 'Describe it, get a workflow',
    text: 'Explain a business process in plain English and an AI designs the team of agents for you.',
  },
  {
    icon: Activity,
    title: 'Parallel, observable runs',
    text: 'Independent steps run at the same time, and every step streams live.',
  },
  {
    icon: Hand,
    title: 'Humans stay in control',
    text: 'Approval checkpoints pause a run until a person signs off.',
  },
  {
    icon: BarChart3,
    title: 'Cost and reliability analytics',
    text: 'Track spend, tokens and success rates by workflow and model.',
  },
];

export function LoginPage() {
  const { status, signIn } = useAuth();
  const location = useLocation();
  const from =
    (location.state as { from?: Location } | null)?.from?.pathname ?? '/';
  const config = useQuery({
    queryKey: ['auth-config'],
    queryFn: api.auth.config,
    staleTime: Infinity,
  });

  const google = useMutation({
    mutationFn: api.auth.google,
    onSuccess: (session) => {
      signIn(session);
      toast.success(`Welcome, ${session.user.name.split(' ')[0]}`);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const demo = useMutation({
    mutationFn: api.auth.demo,
    onSuccess: (session) => {
      signIn(session);
      toast.success('Signed in to the demo account');
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  if (status === 'signed-in') return <Navigate to={from} replace />;

  return (
    <div className="grid min-h-screen bg-zinc-50 lg:grid-cols-[1.1fr_1fr] dark:bg-zinc-950">
      {/* Pitch */}
      <section className="relative hidden overflow-hidden bg-zinc-950 px-12 py-14 text-white lg:flex lg:flex-col">
        <div
          className="absolute inset-0 opacity-60"
          style={{
            background:
              'radial-gradient(60% 50% at 20% 10%, rgba(6,182,212,0.35), transparent), radial-gradient(50% 40% at 90% 90%, rgba(14,116,144,0.45), transparent)',
          }}
          aria-hidden
        />
        <div className="relative flex items-center gap-2.5">
          <LogoMark />
          <span className="text-[15px] font-semibold tracking-tight">
            Metagross
          </span>
        </div>
        <div className="relative mt-auto max-w-lg">
          <h1 className="text-4xl font-semibold leading-tight tracking-tight">
            Design teams of AI agents. Run them in parallel. Stay in control.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-zinc-300">
            Metagross orchestrates multi-agent LLM workflows as graphs, with
            human approval checkpoints and cost visibility built in.
          </p>
          <ul className="mt-10 grid gap-6 sm:grid-cols-2">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <Icon className="h-5 w-5 text-brand-300" />
                <p className="mt-2 text-sm font-medium">{title}</p>
                <p className="mt-1 text-sm leading-relaxed text-zinc-400">
                  {text}
                </p>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative mt-auto pt-10 text-xs text-zinc-500">
          NestJS · BullMQ · Redis · MySQL · React · OpenAI
        </p>
      </section>

      {/* Sign in */}
      <section className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <LogoMark />
            <span className="text-[15px] font-semibold tracking-tight">
              Metagross
            </span>
          </div>
          <p className="mb-8 text-sm leading-relaxed text-zinc-600 lg:hidden dark:text-zinc-400">
            Design teams of AI agents, run them in parallel, and stay in control
            with approval checkpoints and cost analytics.
          </p>
          <h2 className="text-2xl font-semibold tracking-tight">Welcome</h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Sign in to build and run your own workflows.
          </p>

          <div className="mt-8 space-y-4">
            {config.isPending ? (
              <Spinner className="py-4" />
            ) : (
              <>
                {config.data?.googleClientId ? (
                  <GoogleButton
                    clientId={config.data.googleClientId}
                    onCredential={(credential) => google.mutate(credential)}
                  />
                ) : null}

                {config.data?.googleClientId && config.data.demoEnabled ? (
                  <div className="flex items-center gap-3 text-xs text-zinc-400">
                    <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
                    or
                    <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
                  </div>
                ) : null}

                {config.data?.demoEnabled ? (
                  <div className="space-y-2">
                    <Button
                      variant={
                        config.data.googleClientId ? 'secondary' : 'primary'
                      }
                      className="h-11 w-full justify-center rounded-full"
                      onClick={() => demo.mutate()}
                      loading={demo.isPending}
                    >
                      <Sparkles className="h-4 w-4" /> Try the demo, no sign-up
                    </Button>
                    <p className="text-center text-xs text-zinc-500 dark:text-zinc-400">
                      A shared account with sample workflows and a daily run
                      limit.
                    </p>
                  </div>
                ) : null}

                {!config.data?.googleClientId && !config.data?.demoEnabled ? (
                  <p className="text-sm text-zinc-500">
                    Sign-in isn’t configured on this server. Set{' '}
                    <code className="font-mono text-xs">GOOGLE_CLIENT_ID</code>{' '}
                    or enable the demo account.
                  </p>
                ) : null}
                {google.isPending ? (
                  <Spinner className="py-2" label="Signing you in…" />
                ) : null}
              </>
            )}
          </div>

          <p className="mt-10 text-xs leading-relaxed text-zinc-400">
            Signing in with Google shares your name, email address and profile
            picture with Metagross. Your workflows are private to your account.
          </p>
        </div>
      </section>
    </div>
  );
}
