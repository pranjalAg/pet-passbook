"use client";

import { FormEvent, useState } from "react";

export type CareRecordEditable = {
    id: number;
    pet_id: number;
    category: "vaccine" | "deworming";
    product_name: string;
    vet_name?: string | null;
    administered_date: string;
    version: number;
};

export default function CareRecordForm({
                                           petId,
                                           initialRecord,
                                           onClose,
                                       }: {
    petId?: number;
    initialRecord?: CareRecordEditable | null;
    onClose?: () => void;
}) {
    const [category, setCategory] = useState<"vaccine" | "deworming">(
        initialRecord?.category ?? "vaccine"
    );
    const [productName, setProductName] = useState(initialRecord?.product_name ?? "");
    const [vet, setVet] = useState(initialRecord?.vet_name ?? "");
    const [administeredDate, setAdministeredDate] = useState(
        initialRecord?.administered_date ?? ""
    );
    const [msg, setMsg] = useState<string | null>(null);
    const [recordId, setRecordId] = useState<number | null>(initialRecord?.id ?? null);
    const [version, setVersion] = useState<number | null>(initialRecord?.version ?? null);

    async function handleSubmit(e: FormEvent) {
        e.preventDefault();
        if (!recordId && !petId) {
            setMsg("Select a pet first");
            return;
        }
        const isUpdate = recordId !== null;
        const res = await fetch(`/api/care`, {
            method: isUpdate ? "PATCH" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(
                isUpdate
                    ? {
                        id: recordId,
                        version,
                        category,
                        product_name: productName,
                        vet_name: vet,
                        administered_date: administeredDate,
                    }
                    : {
                        pet_id: petId,
                        category,
                        product_name: productName,
                        vet_name: vet,
                        administered_date: administeredDate,
                    }
            ),
        });
        const data = await res.json();
        if (!res.ok) {
            if (res.status === 409) {
                setMsg(data.error || 'There is a conflict, refresh the page');
            }
            setMsg(data.error || `Error ${res.status}`);
            return;
        }
        setRecordId(data.record.id);
        setVersion(data.record.version);
        setMsg("Saved");
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-4 text-xs">
            <h3 className="text-sm font-medium text-zinc-100">Care Record</h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                    <label
                        htmlFor="care-category"
                        className="mb-1 block font-medium text-zinc-400"
                    >
                        Category
                    </label>
                    <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value as "vaccine" | "deworming")}
                        id="care-category"
                        name="category"
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-zinc-100"
                    >
                        <option value="vaccine">vaccine</option>
                        <option value="deworming">deworming</option>
                    </select>
                </div>

                <div>
                    <label
                        htmlFor="care-product-name"
                        className="mb-1 block font-medium text-zinc-400"
                    >
                        Product Name
                    </label>
                    <input
                        id="care-product-name"
                        name="product_name"
                        type="text"
                        placeholder="Product name"
                        value={productName}
                        onChange={(e) => setProductName(e.target.value)}
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-zinc-100 placeholder:text-zinc-600"
                    />
                </div>

                <div>
                    <label
                        htmlFor="care-vet-name"
                        className="mb-1 block font-medium text-zinc-400"
                    >
                        Vet Name
                    </label>
                    <input
                        id="care-vet-name"
                        name="vet_name"
                        value={vet}
                        onChange={(e) => setVet(e.target.value)}
                        type="text"
                        placeholder="Vet name"
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-zinc-100 placeholder:text-zinc-600"
                    />
                </div>

                <div>
                    <label
                        htmlFor="care-administered-date"
                        className="mb-1 block font-medium text-zinc-400"
                    >
                        Administered Date
                    </label>
                    <input
                        id="care-administered-date"
                        name="administered_date"
                        type="date"
                        value={administeredDate}
                        onChange={(e) => setAdministeredDate(e.target.value)}
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 font-mono text-zinc-100"
                    />
                </div>
            </div>

            {msg ? <p className="text-sm text-zinc-300">{msg}</p> : null}

            <div className="flex justify-end pt-1">
                <button
                    type="submit"
                    className="rounded-lg bg-zinc-100 px-3.5 py-2 font-medium text-zinc-950 transition-colors hover:bg-white"
                >
                    {recordId ? "Update" : "Save"}
                </button>
            </div>
        </form>
    );
}