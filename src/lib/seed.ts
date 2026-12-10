import type Database from "better-sqlite3";

function formatIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function subtractMonthsAndDays(
  referenceDate: Date,
  months: number,
  days = 0
): string {
  const targetMonthStart = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth() - months,
    1
  );
  const lastDayOfTargetMonth = new Date(
    targetMonthStart.getFullYear(),
    targetMonthStart.getMonth() + 1,
    0
  ).getDate();
  const clampedDay = Math.min(referenceDate.getDate(), lastDayOfTargetMonth);

  const result = new Date(
    targetMonthStart.getFullYear(),
    targetMonthStart.getMonth(),
    clampedDay - days
  );

  return formatIsoDate(result);
}

export function seedDatabase(
  db: Database.Database,
  referenceDate: Date = new Date()
): void {
  const runSeed = db.transaction(() => {
    const userCount = (
      db.prepare("SELECT COUNT(*) AS count FROM users").get() as {
        count: number;
      }
    ).count;

    if (userCount === 0) {
      const insertUser = db.prepare(
        "INSERT INTO users (name, email, password) VALUES (?, ?, ?)"
      );
      insertUser.run("Alex", "alex@home.local", "pass1234");
      insertUser.run("Sam", "sam@home.local", "pass1234");
    }

    const petCount = (
      db.prepare("SELECT COUNT(*) AS count FROM pets").get() as {
        count: number;
      }
    ).count;

    if (petCount === 0) {
      const insertPet = db.prepare(
        "INSERT INTO pets (name, species, birth_date, breed) VALUES (?, ?, ?, ?)"
      );

      // 1. Young puppy (~3 months old, dog)
      insertPet.run(
        "Milo",
        "dog",
        subtractMonthsAndDays(referenceDate, 3, 0),
        "Golden Retriever"
      );

      // 2. Adolescent dog (~11.5 months old, near 12-month adult cutoff)
      insertPet.run(
        "Pepper",
        "dog",
        subtractMonthsAndDays(referenceDate, 11, 15),
        "Border Collie"
      );

      // 3. Adult dog (~3 years old)
      insertPet.run(
        "Barnaby",
        "dog",
        subtractMonthsAndDays(referenceDate, 36, 0),
        "French Bulldog"
      );

      // 4. Young kitten (~4 months old, cat)
      insertPet.run(
        "Luna",
        "cat",
        subtractMonthsAndDays(referenceDate, 4, 0),
        "Domestic Shorthair"
      );
    }
  });

  runSeed();
}
