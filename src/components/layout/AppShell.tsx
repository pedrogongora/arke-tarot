import { Navbar } from './Navbar';
import { ThemeSync } from './ThemeSync';

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <ThemeSync />
      <Navbar />
      <main className="flex-1 w-full">{children}</main>
    </div>
  );
}
