import { describe, expect, it } from "vitest";
import { createDatabase } from "@/lib/db";
import { seedDatabase } from "@/lib/seed";
import {
  calculatePetAge,
  isValidIsoDate,
  validatePetInput,
} from "@/lib/pets";

describe("baseline foundation setup", () => {
  it("runs vitest cleanly", () => {
    expect(1 + 1).toBe(2);
  });

  it("initializes users and pets tables with foreign_keys enabled and idempotent seed data", () => {
    const db = createDatabase(":memory:");

    const fkResult = db.pragma("foreign_keys", { simple: true });
    expect(fkResult).toBe(1);

    const tables = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
      )
      .all() as Array<{ name: string }>;
    expect(tables.map((t) => t.name)).toEqual(["pets", "users"]);

    const users = db
      .prepare("SELECT name, email FROM users ORDER BY id ASC")
      .all() as Array<{ name: string; email: string }>;
    expect(users).toEqual([
      { name: "Alex", email: "alex@home.local" },
      { name: "Sam", email: "sam@home.local" },
    ]);

    const pets = db
      .prepare(
        "SELECT name, species, birth_date, breed FROM pets ORDER BY id ASC"
      )
      .all() as Array<{
      name: string;
      species: string;
      birth_date: string;
      breed: string | null;
    }>;
    expect(pets).toHaveLength(4);
    expect(pets.filter((p) => p.species === "dog")).toHaveLength(3);
    expect(pets.filter((p) => p.species === "cat")).toHaveLength(1);
    for (const pet of pets) {
      expect(isValidIsoDate(pet.birth_date)).toBe(true);
    }

    // Verify seeding is idempotent when called again
    seedDatabase(db);
    const userCount = (
      db.prepare("SELECT COUNT(*) AS count FROM users").get() as {
        count: number;
      }
    ).count;
    const petCount = (
      db.prepare("SELECT COUNT(*) AS count FROM pets").get() as { count: number }
    ).count;
    expect(userCount).toBe(2);
    expect(petCount).toBe(4);

    db.close();
  });

  it("calculates pet ages accurately across life stages", () => {
    const ref = new Date(2026, 11, 6); // 2026-12-06
    expect(calculatePetAge("2026-09-06", ref)).toBe("3 months");
    expect(calculatePetAge("2025-12-22", ref)).toBe("11.5 months");
    expect(calculatePetAge("2023-12-06", ref)).toBe("3 years");
    expect(calculatePetAge("2026-08-06", ref)).toBe("4 months");
  });

  it("validates pet payloads for creation and editing", () => {
    expect(
      validatePetInput(
        {
          name: "  Milo ",
          species: "dog",
          birth_date: "2026-09-06",
          breed: "  ",
        },
        "2026-12-06"
      )
    ).toEqual({
      data: {
        name: "Milo",
        species: "dog",
        birth_date: "2026-09-06",
        breed: null,
      },
    });

    expect(
      validatePetInput(
        {
          name: "Luna",
          species: "bird",
          birth_date: "2026-09-06",
        },
        "2026-12-06"
      )
    ).toEqual({ error: "Species must be 'dog' or 'cat'." });

    expect(
      validatePetInput(
        {
          name: "Luna",
          species: "cat",
          birth_date: "2027-01-01",
        },
        "2026-12-06"
      )
    ).toEqual({ error: "Birth date cannot be in the future." });
  });
});
