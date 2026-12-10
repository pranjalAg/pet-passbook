import { NextRequest, NextResponse } from "next/server";
import { nextDueDate, rankAlerts } from "@/lib/care";
import { getDb } from "@/lib/db";

export async function GET() {
    const db = getDb();
    const today = new Date().toDateString();
    const rows = db.prepare(
        "SELECT * FROM care_records ORDER BY id DESC"
    ).all();
    return NextResponse.json(rankAlerts(rows as any[], today));
}

export async function POST(req: NextRequest) {
    const db = getDb();
    const input = await req.json();
    const pet = db.prepare(
        "SELECT birth_date FROM pets WHERE id=?"
    ).get(Number(input.pet_id)) as { birth_date: string } | undefined;
    if (!pet) {
        return NextResponse.json({ error: "pet not found" }, { status: 404 });
    }
    const { dueDate } = nextDueDate(pet.birth_date, input.category, input.administered_date);
    const info = db.prepare(
        "INSERT INTO care_records (pet_id, category, product_name, vet_name, administered_date, due_date) VALUES (?,?,?,?,?,?)"
    ).run(
        Number(input.pet_id),
        input.category,
        input.product_name,
        input.vet_name || null,
        input.administered_date,
        dueDate
    );

    const record = db.prepare(
        "SELECT * FROM care_records WHERE id=?"
    ).get(info.lastInsertRowid);
    return NextResponse.json({ record }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
    const db = getDb();
    const input = await req.json();

    const existing = db.prepare(
        "SELECT c.*, p.birth_date FROM care_records c JOIN pets p ON p.id = c.pet_id WHERE c.id=?"
    ).get(Number(input.id)) as any;

    if (!existing) {
        return NextResponse.json({ error: "care record not found" }, { status: 404 });
    }
    if (existing.version !== input.version) {
        return NextResponse.json({ error: "There is a conflict" }, { status: 409 });
    }


    const nextCategory = input.category ?? existing.category;
    const nextDate = input.administered_date ?? existing.administered_date;

    const { dueDate } = nextDueDate(existing.birth_date, nextCategory, nextDate);
    const res = db.prepare(
        "UPDATE care_records SET category=?, product_name=?, vet_name=?, administered_date=?, due_date=?, version=? WHERE id=? AND version=?"
    ).run(
        nextCategory,
        input.product_name ?? existing.product_name,
        input.vet_name ?? existing.vet_name,
        nextDate,
        dueDate,
        existing.version+1,
        Number(input.id),
        input.version
    );
    if(res.changes === 0){
        return NextResponse.json({ error: "There is a conflict" }, { status: 409 });
    }
    const record = db.prepare(
        "SELECT * FROM care_records WHERE id=?"
    ).get(Number(input.id));
    return NextResponse.json({ record });
}