import { mailConfig, sendMail, isMailAddress } from "@/lib/mailer";
import { loadSiteContent } from "@/lib/site";

/**
 * Tell the shop about a new Contact-form message, by email to the support address
 * entered in Admin > Content. Does nothing when email is not set up or no address is
 * entered; the message is in Admin > Messages either way. Never throws.
 * The subject is fixed text: nothing the visitor typed goes into a mail header.
 */
export async function notifyContactMessage(m: { name: string; email: string; phone: string | null; message: string }): Promise<void> {
  try {
    if (!mailConfig()) return;
    const { settings } = await loadSiteContent();
    const to = settings["contact.email"].trim();
    if (!isMailAddress(to)) return;
    const text = [`New message from the Contact form.`, ``, `From: ${m.name} <${m.email}>`, m.phone ? `Phone: ${m.phone}` : null, ``, m.message, ``, `Reply to the sender at ${m.email}. Messages are also in Admin > Messages.`]
      .filter((l) => l !== null)
      .join("\n");
    const result = await sendMail({ to, subject: "New message from the Srizoni.com Contact form", text });
    if (!result.ok) console.error("contact notification failed:", result.error);
  } catch (err) {
    console.error("contact notification failed:", err instanceof Error ? err.message : "unknown error");
  }
}
