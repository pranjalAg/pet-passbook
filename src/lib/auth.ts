import { cookies } from "next/headers";
import { getDb } from "./db";
import { SESSION_COOKIE_NAME } from "./session";

export { SESSION_COOKIE_NAME };

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  created_at: string;
}

export async function getSessionUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const rawUserId = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!rawUserId) {
    return null;
  }

  const userId = Number.parseInt(rawUserId, 10);
  if (!Number.isInteger(userId) || userId <= 0) {
    return null;
  }

  const db = getDb();
  const user = db
    .prepare("SELECT id, name, email, created_at FROM users WHERE id = ?")
    .get(userId) as AuthUser | undefined;

  return user ?? null;
}
