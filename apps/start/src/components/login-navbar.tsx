import { Link } from '@tanstack/react-router';
import { cn } from '@/utils/cn';

export function LoginNavbar({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'row absolute top-0 left-0 z-10 w-full items-center justify-between p-8',
        className
      )}
    >
      <Link className="row items-center" to="/">
        <span className="font-bold text-foreground text-sm tracking-[0.06em]">
          LOMI. INC
        </span>
      </Link>
    </div>
  );
}
