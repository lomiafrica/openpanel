import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { AlertCircle } from 'lucide-react';
import { z } from 'zod';
import { Or } from '@/components/auth/or';
import { SignInEmailForm } from '@/components/auth/sign-in-email-form';
import { SignInGithub } from '@/components/auth/sign-in-github';
import { SignInGoogle } from '@/components/auth/sign-in-google';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useCookieStore } from '@/hooks/use-cookie-store';
import { useTRPC } from '@/integrations/trpc/react';
import { createTitle, PAGE_TITLES } from '@/utils/title';

export const Route = createFileRoute('/_login/login')({
  component: LoginPage,
  head: () => ({
    meta: [
      { title: createTitle(PAGE_TITLES.LOGIN) },
      { name: 'robots', content: 'noindex, follow' },
    ],
  }),
  validateSearch: z.object({
    error: z.string().optional(),
    correlationId: z.string().optional(),
    inviteId: z.string().optional(),
  }),
  // lomi.africa: which sign-in methods this deploy allows (see LOMI.md).
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(
      context.trpc.auth.providers.queryOptions()
    );
  },
});

function LoginPage() {
  const { error, correlationId, inviteId } = Route.useSearch();
  const trpc = useTRPC();
  const { data: providers } = useSuspenseQuery(
    trpc.auth.providers.queryOptions()
  );
  const [lastProvider] = useCookieStore<null | string>(
    'last-auth-provider',
    null
  );

  return (
    <div className="col mx-auto w-full max-w-[300px] gap-6 text-center">
      {error && (
        <Alert
          className="border-destructive/20 bg-destructive/10 text-left"
          variant="destructive"
        >
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            <p>{error}</p>
            {correlationId && <p>Correlation ID: {correlationId}</p>}
          </AlertDescription>
        </Alert>
      )}

      <div className="space-y-4">
        {providers.google && (
          <SignInGoogle
            inviteId={inviteId}
            isLastUsed={lastProvider === 'google'}
            type="sign-in"
          />
        )}
        {providers.github && (
          <SignInGithub
            inviteId={inviteId}
            isLastUsed={lastProvider === 'github'}
            type="sign-in"
          />
        )}
      </div>
      {providers.password && (
        <>
          <Or />
          <SignInEmailForm
            inviteId={inviteId}
            isLastUsed={lastProvider === 'email'}
          />
        </>
      )}
    </div>
  );
}
