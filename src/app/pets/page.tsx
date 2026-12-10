import { Suspense } from "react";
import { redirect } from "next/navigation";
import AppShell from "@/components/AppShell";
import PetProfilesClient from "@/components/PetProfilesClient";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import type { Pet } from "@/lib/pets";

async function PetProfilesGate() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }

  const db = getDb();
  const pets = db
    .prepare(
      "SELECT id, name, species, birth_date, breed, created_at FROM pets ORDER BY id ASC"
    )
    .all() as Pet[];

  return (
    <AppShell user={user}>
      <PetProfilesClient initialPets={pets} />
    </AppShell>
  );
}

function PetProfilesFallback() {
  return (
    <div className="min-h-screen bg-zinc-950">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-8">
        <div className="h-7 w-40 animate-pulse rounded-lg bg-zinc-900" />
        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="h-40 animate-pulse rounded-2xl border border-zinc-800/60 bg-zinc-900/40" />
          <div className="h-40 animate-pulse rounded-2xl border border-zinc-800/60 bg-zinc-900/40" />
        </div>
      </div>
    </div>
  );
}

export default function PetsPage() {
  return (
    <Suspense fallback={<PetProfilesFallback />}>
      <PetProfilesGate />
    </Suspense>
  );
}
