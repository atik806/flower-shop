import "server-only";
import { adminAuth } from "./admin";

export type Caller = { uid: string; email?: string; admin: boolean; name?: string };

/** The signed-in Firebase user behind a request (Authorization: Bearer <ID token>), or null for guests. */
export async function callerFrom(request: Request): Promise<Caller | null> {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return null;
  try {
    const decoded = await adminAuth().verifyIdToken(token);
    return { uid: decoded.uid, email: decoded.email, admin: decoded.admin === true, name: decoded.name as string | undefined };
  } catch {
    return null;
  }
}

export const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
