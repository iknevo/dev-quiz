import { HealthBadge } from "@/features/public/components/health-badge";

export default function LandingRoute() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
      <h1 className="font-pixel text-4xl">DevQuiz</h1>
      <p className="text-muted-foreground">
        Practice frontend, backend, React, Next.js and more.
      </p>
      <HealthBadge />
    </main>
  );
}
