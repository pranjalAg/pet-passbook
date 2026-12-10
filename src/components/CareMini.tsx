"use client";

import { calculatePetAge } from "@/lib/pets";
import {useEffect, useState} from "react";

export default function CareMini({pets, today}: {
    pets: any[];
    today: string;
}) {
    const [records, setRecords] = useState<any[]>([]);

    useEffect(() => {
        fetch("/api/care")
            .then(res => res.ok ? res.json() : [])
            .then(data => setRecords(Array.isArray(data) ? data : []))
        .catch(err => setRecords([]));
    },[])
    const [year, month, day] = today.split("-").map(Number);
    const referenceDate = new Date(year, month - 1, day);

    return (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {pets.map((pet) => {
                const petRecs = records.filter((r) =>r.pet_id === pet.id);
                const lastVaccineData = petRecs.filter((r) => r.category === 'vaccine').sort((a, b) => b.administered_date.localeCompare(a.administered_date))[0];
                const lastDewormingData = petRecs.filter((r) => r.category === 'deworming').sort((a, b) => b.administered_date.localeCompare(a.administered_date))[0];
                const hasRedAlert = Boolean(lastDewormingData?.isRedAlert);

                    return(
                    <article
                    key={pet.id}
                        className={`rounded-2xl border bg-zinc-900/50 p-5 text-zinc-100 ${hasRedAlert ? 'border-red-500/50' : 'border-zinc-800/80'}`}
                    >
                        <div className="flex items-baseline justify-between gap-2">
                            <h2 className="text-base font-semibold tracking-tight text-zinc-50">
                                {pet.name}
                            </h2>
                            <span className="font-mono text-xs text-zinc-400">
                          Age: {calculatePetAge(pet.birth_date, referenceDate)}
                        </span>
                        </div>

                        <dl className="mt-4 space-y-2 rounded-xl border border-zinc-800/70 bg-zinc-950/60 p-3.5 text-xs">
                            <div className="flex items-center justify-between gap-2">
                                <dt className="text-zinc-500">Last Vaccination</dt>
                                <dd className="font-mono text-zinc-200">
                                    {lastVaccineData ? `${lastVaccineData.administered_date} · Due ${lastVaccineData.due_date}` : '— · Due —'}
                                </dd>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <dt className="text-zinc-500">
                                    <span>Last Deworming</span>
                                    {hasRedAlert ? (
                                        <span className={'inline-flex h-4 w-4 items-center justify-center rounded-full border border-red-500/50 bg-red-500/15 font-bold'}>!</span>
                                    ) : null}
                                </dt>
                                <dd className="font-mono text-zinc-200">
                                    {lastDewormingData ? `${lastDewormingData.administered_date} · Due ${lastDewormingData.due_date}` : '— · Due —'}</dd>
                            </div>
                        </dl>
                    </article>
                );
            }
            )}
        </div>
    );
}