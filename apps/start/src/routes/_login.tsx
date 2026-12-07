import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';
import { LoginNavbar } from '@/components/login-navbar';

export const Route = createFileRoute('/_login')({
  beforeLoad: async ({ context }) => {
    if (context.session?.session) {
      throw redirect({ to: '/' });
    }
  },
  component: AuthLayout,
});

function AuthLayout() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center px-4 py-16">
      <LoginNavbar />
      <div className="mx-auto w-full max-w-md px-4">
        <Outlet />
      </div>
    </div>
  );
}
