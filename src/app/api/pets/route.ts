import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { validatePetInput, type Pet } from "@/lib/pets";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const pets = db
    .prepare(
      "SELECT id, name, species, birth_date, breed, created_at FROM pets ORDER BY id ASC"
    )
    .all() as Pet[];

  return NextResponse.json({ pets });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: {
    name?: unknown;
    species?: unknown;
    birth_date?: unknown;
    breed?: unknown;
  };
  try {
    body = (await request.json()) as {
      name?: unknown;
      species?: unknown;
      birth_date?: unknown;
      breed?: unknown;
    };
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const validation = validatePetInput(body);
  if ("error" in validation) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const { name, species, birth_date, breed } = validation.data;
  const db = getDb();
  const result = db
    .prepare(
      "INSERT INTO pets (name, species, birth_date, breed) VALUES (?, ?, ?, ?)"
    )
    .run(name, species, birth_date, breed);

  const pet = db
    .prepare(
      "SELECT id, name, species, birth_date, breed, created_at FROM pets WHERE id = ?"
    )
    .get(result.lastInsertRowid) as Pet;

  return NextResponse.json({ pet }, { status: 201 });
}
