import { adminDb } from "@/lib/firebase/admin";
import { json, requireAdmin } from "@/lib/firebase/server-auth";
import { MESSAGES, SUBSCRIBERS, type ContactMessage, type Subscriber } from "@/lib/messages";

/** Admin: contact-form messages (latest 200) and every newsletter subscriber. */
export async function GET(request: Request) {
  const { error } = await requireAdmin(request);
  if (error) return error;
  const db = adminDb();
  const [messages, subscribers] = await Promise.all([
    db.collection(MESSAGES).orderBy("atIso", "desc").limit(200).get(),
    db.collection(SUBSCRIBERS).orderBy("atIso", "desc").limit(5000).get(),
  ]);
  return json({
    messages: messages.docs.map((d) => {
      const { at: _at, ...data } = d.data();
      void _at;
      return { ...data, id: d.id } as ContactMessage;
    }),
    subscribers: subscribers.docs.map((d) => ({ id: d.id, email: d.data().email, atIso: d.data().atIso }) as Subscriber),
  });
}
