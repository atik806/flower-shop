// Contact-form messages and newsletter sign-ups. Plain module: shared by the API and the admin page.

export const MESSAGES = "messages";
export const SUBSCRIBERS = "subscribers";

export const contactTopics = ["An existing order", "A custom arrangement", "Corporate or event flowers", "Something else"] as const;

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  topic: string;
  /** Order number the customer gave, or "". */
  order: string;
  message: string;
  atIso: string;
  status: "new" | "done";
  /** Set when the sender was signed in. */
  uid?: string;
};

export type Subscriber = {
  id: string;
  email: string;
  atIso: string;
};

/** Firestore document ids for messages and subscribers (random ids / email hashes). */
export const isDocId = (id: string) => /^[A-Za-z0-9]{16,64}$/.test(id);
