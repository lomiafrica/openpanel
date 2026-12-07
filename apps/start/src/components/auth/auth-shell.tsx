import { LogoSquare } from '../logo';

/** Minimal single-column LOMI. INC internal login shell. */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="flex items-center justify-between p-6 lg:px-10 lg:py-8">
        <a className="row items-center gap-2.5 font-semibold tracking-tight" href="/">
          <LogoSquare className="size-8 shrink-0" />
          <span>LOMI. INC</span>
        </a>
        <span className="rounded-full bg-def-200 px-2.5 py-1 text-muted-foreground text-xs">
          Analytics
        </span>
      </header>
      <main className="flex flex-1 items-center justify-center px-6 py-6 lg:px-10">
        <div className="w-full max-w-[400px]">{children}</div>
      </main>
      <footer className="p-6 text-center text-muted-foreground text-xs lg:px-10">
        <span>© LOMI. INC</span>
      </footer>
    </div>
  );
}

export function AuthHeading({
  title,
  description,
}: {
  title: string;
  description?: React.ReactNode;
}) {
  return (
    <div className="col gap-2">
      <h1 className="font-semibold text-2xl tracking-tight">{title}</h1>
      {description && (
        <p className="text-base text-muted-foreground">{description}</p>
      )}
    </div>
  );
}
