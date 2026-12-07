import { Link } from '@tanstack/react-router';
import { LogoSquare } from './logo';
import { cn } from '@/utils/cn';

export function LoginNavbar({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'row absolute top-0 left-0 z-10 w-full items-center justify-between p-8',
        className
      )}
    >
      <Link className="row items-center gap-2" to="/">
        <LogoSquare className="size-8 shrink-0" />
        <span className="font-semibold text-foreground text-sm tracking-tight">
          lomi.
        </span>
      </Link>
    </div>
  );
}
