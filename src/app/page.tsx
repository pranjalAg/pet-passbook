import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import AppShell from "@/components/AppShell";
import CareMini from "@/components/CareMini";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

async function DashboardGate() {
  await connection();

  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const db = getDb();
  const pets = db
      .prepare(
          "SELECT id, name, species, birth_date, breed FROM pets ORDER BY id ASC"
      )
      .all();
  const today = new Date().toISOString().slice(0, 10);

  return (
      <AppShell user={user}>
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
              Dashboard
            </h1>
            <p className="mt-1 text-sm text-zinc-400">
              Vaccination and deworming schedules and alerts.
            </p>
          </div>

          <CareMini pets={pets} today={today} />
        </div>
      </AppShell>
  );
}

function DashboardFallback() {
  return (
      <div className="min-h-screen bg-zinc-950">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-8">
          <div className="h-7 w-36 animate-pulse rounded-lg bg-zinc-900" />
          <div className="mt-8 h-80 animate-pulse rounded-2xl border border-zinc-800/60 bg-zinc-900/30" />
        </div>
      </div>
  );
}

export default function HomePage() {
  return (
      <Suspense fallback={<DashboardFallback />}>
        <DashboardGate />
      </Suspense>
  );
}