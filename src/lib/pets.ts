export type PetSpecies = "dog" | "cat";

export interface Pet {
  id: number;
  name: string;
  species: PetSpecies;
  birth_date: string;
  breed: string | null;
  created_at: string;
}

export interface ValidatedPetInput {
  name: string;
  species: PetSpecies;
  birth_date: string;
  breed: string | null;
}

export function getTodayIsoLocal(referenceDate: Date = new Date()): string {
  const year = referenceDate.getFullYear();
  const month = String(referenceDate.getMonth() + 1).padStart(2, "0");
  const day = String(referenceDate.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [yearStr, monthStr, dayStr] = value.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

export function validatePetInput(
  body: {
    name?: unknown;
    species?: unknown;
    birth_date?: unknown;
    breed?: unknown;
  },
  todayIso: string = getTodayIsoLocal()
): { data: ValidatedPetInput } | { error: string } {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const species = typeof body.species === "string" ? body.species.trim() : "";
  const birthDate =
    typeof body.birth_date === "string" ? body.birth_date.trim() : "";
  const breed =
    typeof body.breed === "string" && body.breed.trim().length > 0
      ? body.breed.trim()
      : null;

  if (!name) {
    return { error: "Pet name is required." };
  }

  if (species !== "dog" && species !== "cat") {
    return { error: "Species must be 'dog' or 'cat'." };
  }

  if (!isValidIsoDate(birthDate)) {
    return { error: "Birth date must be a valid YYYY-MM-DD date." };
  }

  if (birthDate > todayIso) {
    return { error: "Birth date cannot be in the future." };
  }

  return {
    data: {
      name,
      species,
      birth_date: birthDate,
      breed,
    },
  };
}

export function calculatePetAge(
  birthDateIso: string,
  referenceDate: Date = new Date()
): string {
  if (!isValidIsoDate(birthDateIso)) {
    return "Unknown age";
  }

  const [birthY, birthM, birthD] = birthDateIso.split("-").map(Number);
  const refY = referenceDate.getFullYear();
  const refM = referenceDate.getMonth() + 1;
  const refD = referenceDate.getDate();

  let years = refY - birthY;
  let months = refM - birthM;
  let days = refD - birthD;

  if (days < 0) {
    // Days in the previous calendar month relative to referenceDate
    const daysInPrevMonth = new Date(refY, refM - 1, 0).getDate();
    days += daysInPrevMonth;
    months -= 1;
  }

  if (months < 0) {
    years -= 1;
    months += 12;
  }

  if (years < 0) {
    return "Newborn";
  }

  const totalMonths = years * 12 + months;

  if (totalMonths === 0) {
    if (days >= 7) {
      const weeks = Math.floor(days / 7);
      return `${weeks} ${weeks === 1 ? "week" : "weeks"}`;
    }
    return `${days} ${days === 1 ? "day" : "days"}`;
  }

  if (totalMonths < 12) {
    if (days >= 14) {
      return `${totalMonths}.5 months`;
    }
    return `${totalMonths} ${totalMonths === 1 ? "month" : "months"}`;
  }

  if (months === 0) {
    return `${years} ${years === 1 ? "year" : "years"}`;
  }

  return `${years} ${years === 1 ? "yr" : "yrs"} ${months} mo`;
}
