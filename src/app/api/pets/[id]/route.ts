import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { validatePetInput, type Pet } from "@/lib/pets";

export async function PATCH(
  request: NextRequest,
  context: RouteContext<"/api/pets/[id]">
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: rawId } = await context.params;
  const petId = Number(rawId);
  if (!Number.isInteger(petId) || petId <= 0) {
    return NextResponse.json({ error: "Invalid pet ID." }, { status: 400 });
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

  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM pets WHERE id = ?")
    .get(petId) as { id: number } | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Pet not found." }, { status: 404 });
  }

  const { name, species, birth_date, breed } = validation.data;
  db.prepare(
    "UPDATE pets SET name = ?, species = ?, birth_date = ?, breed = ? WHERE id = ?"
  ).run(name, species, birth_date, breed, petId);

  const pet = db
    .prepare(
      "SELECT id, name, species, birth_date, breed, created_at FROM pets WHERE id = ?"
    )
    .get(petId) as Pet;

  return NextResponse.json({ pet });
}
