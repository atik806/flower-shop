import { adminDb } from "@/lib/firebase/admin";
import { json, requireStaff } from "@/lib/firebase/server-auth";
import { MESSAGES, SUBSCRIBERS, type ContactMessage, type Subscriber } from "@/lib/messages";
import { roleAtLeast } from "@/lib/team";

/** Staff: contact-form messages (latest 200). Admins also get every newsletter subscriber. */
export async function GET(request: Request) {
  const { role, error } = await requireStaff(request);
  if (error) return error;
  const db = adminDb();
  const [messages, subscribers] = await Promise.all([
    db.collection(MESSAGES).orderBy("atIso", "desc").limit(200).get(),
    roleAtLeast(role, "admin") ? db.collection(SUBSCRIBERS).orderBy("atIso", "desc").limit(5000).get() : null,
  ]);
  return json({
    messages: messages.docs.map((d) => {
      const { at: _at, ...data } = d.data();
      void _at;
      return { ...data, id: d.id } as ContactMessage;
    }),
    subscribers: (subscribers?.docs ?? []).map((d) => ({ id: d.id, email: d.data().email, atIso: d.data().atIso }) as Subscriber),
  });
}
