"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import CareRecordForm from "@/components/CareRecordForm";
import {
  calculatePetAge,
  getTodayIsoLocal,
  type Pet,
  type PetSpecies,
} from "@/lib/pets";

interface PetProfilesClientProps {
  initialPets: Pet[];
}

const emptySubscribe = () => () => {};

function getTodayIsoSnapshot(): string {
  return getTodayIsoLocal(new Date());
}

function SpeciesIcon({ species }: { species: PetSpecies }) {
  if (species === "cat") {
    return (
        <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-5 w-5"
            aria-hidden="true"
        >
          <path d="M12 5c.67 0 1.35.09 2 .26 1.78-2 5.03-2.84 6.42-2.26 1.4.58-.42 7-.42 7 .57 1.07 1 2.24 1 3.44C21 17.9 16.97 21 12 21s-9-3-9-7.56c0-1.25.5-2.4 1-3.44 0 0-1.89-6.42-.5-7 1.39-.58 4.72.23 6.5 2.23A9.04 9.04 0 0 1 12 5Z" />
          <path d="M8 14v.5" />
          <path d="M16 14v.5" />
          <path d="M11.25 16.25h1.5L12 17l-.75-.75Z" />
        </svg>
    );
  }

  return (
      <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
          aria-hidden="true"
      >
        <path d="M10 5.172C10 3.782 8.423 2.679 6.5 3c-2.823.47-4.113 6.006-4 7 .08.703 1.725 1.722 3.656 1 1.261-.472 1.96-1.45 2.344-2.5" />
        <path d="M14.267 5.172c0-1.39 1.577-2.493 3.5-2.172 2.823.47 4.113 6.006 4 7-.08.703-1.725 1.722-3.656 1-1.261-.472-1.855-1.45-2.239-2.5" />
        <path d="M8 14v.5" />
        <path d="M16 14v.5" />
        <path d="M11.25 16.25h1.5L12 17l-.75-.75Z" />
        <path d="M4.42 11.247A13.152 13.152 0 0 0 4 14.556C4 18.728 7.582 21 12 21s8-2.272 8-6.444c0-1.061-.162-2.2-.493-3.309m-9.243-6.082A8.801 8.801 0 0 1 12 5c.78 0 1.5.108 2.161.306" />
      </svg>
  );
}

export default function PetProfilesClient({
                                            initialPets,
                                          }: PetProfilesClientProps) {
  const router = useRouter();
  const [pets, setPets] = useState<Pet[]>(initialPets);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPet, setEditingPet] = useState<Pet | null>(null);

  const [name, setName] = useState("");
  const [species, setSpecies] = useState<PetSpecies>("dog");
  const [birthDate, setBirthDate] = useState("");
  const [breed, setBreed] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const todayIso = useSyncExternalStore(
      emptySubscribe,
      getTodayIsoSnapshot,
      () => null
  );

  let referenceDate: Date | null = null;
  if (todayIso) {
    const [year, month, day] = todayIso.split("-").map(Number);
    referenceDate = new Date(year, month - 1, day);
  }

  useEffect(() => {
    if (!isModalOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsModalOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isModalOpen]);

  function openAddModal() {
    setEditingPet(null);
    setFormError(null);
    setName("");
    setSpecies("dog");
    setBirthDate("");
    setBreed("");
    setIsModalOpen(true);
  }

  function openEditModal(pet: Pet) {
    setEditingPet(pet);
    setFormError(null);
    setName(pet.name);
    setSpecies(pet.species);
    setBirthDate(pet.birth_date);
    setBreed(pet.breed ?? "");
    setIsModalOpen(true);
  }

  async function handleSubmitPet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setSubmitting(true);

    const isEditing = editingPet !== null;
    const url = isEditing ? `/api/pets/${editingPet.id}` : "/api/pets";
    const method = isEditing ? "PATCH" : "POST";

    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          species,
          birth_date: birthDate,
          breed: breed.trim() || null,
        }),
      });

      const data = (await response.json()) as { pet?: Pet; error?: string };

      if (response.status === 401) {
        router.push("/login");
        router.refresh();
        return;
      }

      if (!response.ok || !data.pet) {
        setFormError(data.error ?? "Unable to save pet.");
        setSubmitting(false);
        return;
      }

      if (isEditing) {
        setPets((prev) =>
            prev.map((item) => (item.id === data.pet!.id ? data.pet! : item))
        );
      } else {
        setPets((prev) => [...prev, data.pet!]);
      }

      setIsModalOpen(false);
      setEditingPet(null);
      setSubmitting(false);
      router.refresh();
    } catch {
      setFormError("Network error while saving pet.");
      setSubmitting(false);
    }
  }

  return (
      <div>
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">
                Pet Profiles
              </h1>
              <span className="rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-0.5 font-mono text-xs text-zinc-400">
              {pets.length} {pets.length === 1 ? "pet" : "pets"}
            </span>
            </div>
            <p className="mt-1 text-sm text-zinc-400">
              Manage shared profiles for every dog and cat in your household.
            </p>
          </div>

          <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-100 px-4 py-2.5 text-sm font-medium text-zinc-950 transition-colors hover:bg-white"
          >
            <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
                aria-hidden="true"
            >
              <path d="M5 12h14" />
              <path d="M12 5v14" />
            </svg>
            Add Pet
          </button>
        </div>

        {pets.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 px-6 py-16 text-center">
              <p className="text-sm font-medium text-zinc-300">
                No pet profiles yet
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Add your first dog or cat to get started.
              </p>
              <button
                  type="button"
                  onClick={openAddModal}
                  className="mt-5 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
              >
                + Add Pet
              </button>
            </div>
        ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {pets.map((pet) => {
                const ageLabel = referenceDate
                    ? calculatePetAge(pet.birth_date, referenceDate)
                    : "—";
                const isDog = pet.species === "dog";

                return (
                    <article
                        key={pet.id}
                        className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-5 transition-colors hover:border-zinc-700/80"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3.5">
                          <div
                              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                                  isDog
                                      ? "border-amber-500/25 bg-amber-500/10 text-amber-300"
                                      : "border-sky-500/25 bg-sky-500/10 text-sky-300"
                              }`}
                          >
                            <SpeciesIcon species={pet.species} />
                          </div>

                          <div>
                            <h2 className="text-lg font-semibold tracking-tight text-zinc-50">
                              {pet.name}
                            </h2>
                            <p className="text-sm text-zinc-400">
                              {pet.breed ?? "Mixed / Unspecified"}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                    <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${
                            isDog
                                ? "border-amber-500/25 bg-amber-500/10 text-amber-300"
                                : "border-sky-500/25 bg-sky-500/10 text-sky-300"
                        }`}
                    >
                      {pet.species}
                    </span>

                          <button
                              type="button"
                              onClick={() => openEditModal(pet)}
                              aria-label={`Edit ${pet.name}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950/70 px-2.5 py-1 text-xs font-medium text-zinc-300 transition-colors hover:border-zinc-700 hover:bg-zinc-900 hover:text-zinc-100"
                          >
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.75"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                            >
                              <path d="M12 20h9" />
                              <path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z" />
                            </svg>
                            Edit
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 rounded-xl border border-zinc-800/70 bg-zinc-950/60 px-3.5 py-2.5">
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-zinc-500">
                            Current Age
                          </p>
                          <p className="mt-0.5 font-mono text-sm font-medium text-zinc-100">
                            {ageLabel}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] uppercase tracking-wider text-zinc-500">
                            Birth Date
                          </p>
                          <p className="mt-0.5 font-mono text-sm text-zinc-300">
                            {pet.birth_date}
                          </p>
                        </div>
                      </div>
                    </article>
                );
              })}
            </div>
        )}

        {isModalOpen ? (
            <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
                onClick={(event) => {
                  if (event.target === event.currentTarget) {
                    setIsModalOpen(false);
                  }
                }}
            >
              <div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="pet-modal-title"
                  className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl"
              >
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <h2
                        id="pet-modal-title"
                        className="text-lg font-semibold tracking-tight text-zinc-50"
                    >
                      {editingPet ? "Edit Pet Profile" : "Add Pet Profile"}
                    </h2>
                    <p className="text-xs text-zinc-400">
                      {editingPet
                          ? `Update details for ${editingPet.name}.`
                          : "Register a new dog or cat to the household passbook."}
                    </p>
                  </div>
                  <button
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      aria-label="Close modal"
                      className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
                  >
                    <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-4 w-4"
                        aria-hidden="true"
                    >
                      <path d="M18 6 6 18" />
                      <path d="m6 6 12 12" />
                    </svg>
                  </button>
                </div>

                <form onSubmit={handleSubmitPet} className="space-y-4">
                  <div>
                    <label
                        htmlFor="pet-name"
                        className="mb-1.5 block text-xs font-medium text-zinc-300"
                    >
                      Name <span className="text-zinc-500">*</span>
                    </label>
                    <input
                        id="pet-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Biscuit"
                        className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>

                  <div>
                <span className="mb-1.5 block text-xs font-medium text-zinc-300">
                  Species <span className="text-zinc-500">*</span>
                </span>
                    <div className="grid grid-cols-2 gap-2.5">
                      {(["dog", "cat"] as const).map((option) => {
                        const active = species === option;
                        return (
                            <button
                                key={option}
                                type="button"
                                onClick={() => setSpecies(option)}
                                className={`flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-medium capitalize transition-colors ${
                                    active
                                        ? "border-emerald-500/60 bg-emerald-500/10 text-zinc-50"
                                        : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                                }`}
                            >
                              <SpeciesIcon species={option} />
                              {option}
                            </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                        htmlFor="pet-birth-date"
                        className="mb-1.5 block text-xs font-medium text-zinc-300"
                    >
                      Birth Date <span className="text-zinc-500">*</span>
                    </label>
                    <input
                        id="pet-birth-date"
                        type="date"
                        required
                        max={todayIso ?? undefined}
                        value={birthDate}
                        onChange={(e) => setBirthDate(e.target.value)}
                        className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 font-mono text-sm text-zinc-100 focus:border-emerald-500/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>

                  <div>
                    <label
                        htmlFor="pet-breed"
                        className="mb-1.5 block text-xs font-medium text-zinc-300"
                    >
                      Breed <span className="text-zinc-500">(optional)</span>
                    </label>
                    <input
                        id="pet-breed"
                        type="text"
                        value={breed}
                        onChange={(e) => setBreed(e.target.value)}
                        placeholder="e.g. Beagle"
                        className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                    />
                  </div>

                  {formError ? (
                      <div
                          role="alert"
                          className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300"
                      >
                        {formError}
                      </div>
                  ) : null}

                  <div className="flex items-center justify-end gap-2.5 pt-2">
                    <button
                        type="button"
                        onClick={() => setIsModalOpen(false)}
                        className="rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-2 text-sm font-medium text-zinc-300 hover:bg-zinc-800"
                    >
                      Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={submitting}
                        className="rounded-xl bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-950 transition-colors hover:bg-white disabled:opacity-60"
                    >
                      {submitting
                          ? "Saving..."
                          : editingPet
                              ? "Save Changes"
                              : "Save Pet"}
                    </button>
                  </div>
                </form>

                <div className="mt-6 border-t border-zinc-800 pt-5">
                  <CareRecordForm petId={editingPet?.id}/>
                </div>
              </div>
            </div>
        ) : null}
      </div>
  );
}