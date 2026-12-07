import { useMutation } from '@tanstack/react-query';
import { Button } from '../ui/button';
import { useTRPC } from '@/integrations/trpc/react';

export function SignInGoogle({
  inviteId,
}: {
  type: 'sign-in' | 'sign-up';
  inviteId?: string;
  isLastUsed?: boolean;
}) {
  const trpc = useTRPC();
  const mutation = useMutation(
    trpc.auth.signInOAuth.mutationOptions({
      onSuccess(res) {
        if (res.url) {
          window.location.href = res.url;
        }
      },
    })
  );
  return (
    <div className="relative">
      <Button
        className="w-full border border-def-300 bg-background text-foreground shadow-sm transition-all duration-200 hover:bg-def-100 hover:shadow-md"
        onClick={() =>
          mutation.mutate({
            provider: 'google',
            inviteId,
          })
        }
        size="lg"
      >
        Connect
      </Button>
    </div>
  );
}
