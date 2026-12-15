import net from "node:net";
import tls from "node:tls";
import { randomBytes } from "node:crypto";

/**
 * Sends email through an SMTP mailbox, with no extra package (Node's own net and
 * tls). On cPanel create a mailbox such as no-reply@yourdomain.com under
 * "Email Accounts" and use its "Connect Devices" details:
 *
 *   SMTP_HOST    mail.yourdomain.com   (use the host name on the certificate, not "localhost")
 *   SMTP_PORT    465 (SSL/TLS, connects encrypted) or 587 (STARTTLS)
 *   SMTP_USER    no-reply@yourdomain.com
 *   SMTP_PASS    the mailbox password
 *   MAIL_FROM    Srizoni.com <no-reply@yourdomain.com>
 *
 * Rules this client keeps:
 *  - The password is only ever sent over an encrypted connection (it refuses
 *    plain text except to this machine itself, for development).
 *  - The server's certificate is always verified.
 *  - Header values are checked for line breaks, so nobody can inject extra
 *    headers or recipients through an address or subject.
 *  - Nothing secret is ever put in an error message or the log.
 */

export type MailConfig = {
  host: string;
  port: number;
  /** true: connect with TLS straight away (port 465). false: plain connect, then STARTTLS. */
  implicitTls: boolean;
  user: string;
  pass: string;
  fromName: string;
  fromAddress: string;
};

const ADDRESS = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;

export function isMailAddress(value: string): boolean {
  return value.length <= 254 && ADDRESS.test(value);
}

/** `Name <a@b.com>` or bare `a@b.com` -> parts, or null if it is not a clean address. */
export function parseFrom(raw: string): { name: string; address: string } | null {
  const text = raw.trim();
  if (/[\r\n\0]/.test(text)) return null;
  const m = /^(.*)<([^<>]+)>$/.exec(text);
  const address = (m ? m[2] : text).trim();
  if (!isMailAddress(address)) return null;
  const name = (m ? m[1] : "").trim().replace(/^"|"$/g, "").trim();
  return { name: name.slice(0, 80), address };
}

export function mailConfig(env: NodeJS.ProcessEnv = process.env): MailConfig | null {
  const host = (env.SMTP_HOST ?? "").trim();
  const user = (env.SMTP_USER ?? "").trim();
  const pass = env.SMTP_PASS ?? "";
  const from = parseFrom(env.MAIL_FROM ?? "");
  const port = Number(env.SMTP_PORT ?? "465");
  if (!host || !user || !pass || !from) return null;
  if (!/^[A-Za-z0-9.-]{1,253}$/.test(host)) return null;
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
  const secure = (env.SMTP_SECURE ?? "").trim().toLowerCase();
  const implicitTls = secure === "true" ? true : secure === "false" ? false : port === 465;
  return { host, port, implicitTls, user, pass, fromName: from.name, fromAddress: from.address };
}

export type MailResult = { ok: true } | { ok: false; error: string };

export type Mail = { to: string; subject: string; text: string; html?: string };

const LOOPBACK = new Set(["localhost", "127.0.0.1"]);
const STEP_TIMEOUT_MS = 15_000;
const TOTAL_TIMEOUT_MS = 40_000;

/** Header text: ASCII goes as it is, anything else as RFC 2047 UTF-8. Line breaks are refused. */
function headerText(value: string): string {
  if (/[\r\n\0]/.test(value)) throw new Error("bad header");
  // eslint-disable-next-line no-control-regex
  return /^[\x20-\x7e]*$/.test(value) ? value : `=?UTF-8?B?${Buffer.from(value, "utf8").toString("base64")}?=`;
}

function wrap64(b64: string): string {
  return b64.replace(/(.{76})/g, "$1\r\n");
}

/** The complete message (headers and body), lines ended with CRLF. */
export function buildMessage(cfg: Pick<MailConfig, "fromName" | "fromAddress">, mail: Mail, now: Date = new Date(), id: string = randomBytes(12).toString("hex")): string {
  if (!isMailAddress(mail.to)) throw new Error("bad recipient");
  const domain = cfg.fromAddress.split("@")[1];
  const from = cfg.fromName ? `${headerText(cfg.fromName)} <${cfg.fromAddress}>` : cfg.fromAddress;
  const headers = [
    `From: ${from}`,
    `To: ${mail.to}`,
    `Subject: ${headerText(mail.subject)}`,
    `Date: ${now.toUTCString().replace("GMT", "+0000")}`,
    `Message-ID: <${id}@${domain}>`,
    "MIME-Version: 1.0",
    "Auto-Submitted: auto-generated",
  ];
  const part = (type: string, body: string) =>
    [`Content-Type: ${type}; charset=UTF-8`, "Content-Transfer-Encoding: base64", "", wrap64(Buffer.from(body, "utf8").toString("base64"))].join("\r\n");
  if (!mail.html) {
    return [...headers, ...part("text/plain", mail.text).split("\r\n")].join("\r\n") + "\r\n";
  }
  const boundary = `b-${randomBytes(12).toString("hex")}`;
  return (
    [
      ...headers,
      `Content-Type: multipart/alternative; boundary="${boundary}"`,
      "",
      `--${boundary}`,
      part("text/plain", mail.text),
      `--${boundary}`,
      part("text/html", mail.html),
      `--${boundary}--`,
    ].join("\r\n") + "\r\n"
  );
}

type Reply = { code: number; lines: string[] };

/** Reads SMTP replies (one or many lines) off a socket, one reply at a time. */
class Reader {
  private buf = "";
  private lines: string[] = [];
  private replies: Reply[] = [];
  private waiter: { resolve: (r: Reply) => void; reject: (e: Error) => void } | null = null;
  private error: Error | null = null;

  constructor(sock: net.Socket) {
    sock.on("data", (chunk) => {
      this.buf += chunk.toString("utf8");
      let i: number;
      while ((i = this.buf.indexOf("\n")) >= 0) {
        const line = this.buf.slice(0, i).replace(/\r$/, "");
        this.buf = this.buf.slice(i + 1);
        this.lines.push(line);
        // "250-more" continues the reply; "250 done" (or a bare "250") ends it.
        if (/^\d{3}( |$)/.test(line)) {
          const reply = { code: Number(line.slice(0, 3)), lines: this.lines };
          this.lines = [];
          const w = this.waiter;
          if (w) {
            this.waiter = null;
            w.resolve(reply);
          } else this.replies.push(reply);
        }
      }
    });
    const fail = (e: Error) => {
      this.error ??= e;
      const w = this.waiter;
      if (w) {
        this.waiter = null;
        w.reject(e);
      }
    };
    sock.on("error", fail);
    sock.on("close", () => fail(new Error("The mail server closed the connection.")));
  }

  next(): Promise<Reply> {
    const queued = this.replies.shift();
    if (queued) return Promise.resolve(queued);
    if (this.error) return Promise.reject(this.error);
    return new Promise<Reply>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.waiter = null;
        reject(new Error("The mail server did not answer in time."));
      }, STEP_TIMEOUT_MS);
      this.waiter = {
        resolve: (r) => {
          clearTimeout(timer);
          resolve(r);
        },
        reject: (e) => {
          clearTimeout(timer);
          reject(e);
        },
      };
    });
  }
}

function connect(cfg: MailConfig): Promise<net.Socket> {
  return new Promise((resolve, reject) => {
    const sock: net.Socket = cfg.implicitTls
      ? tls.connect({ host: cfg.host, port: cfg.port, servername: net.isIP(cfg.host) ? undefined : cfg.host, rejectUnauthorized: true }, () => resolve(sock))
      : net.connect({ host: cfg.host, port: cfg.port }, () => resolve(sock));
    sock.once("error", reject);
    sock.setTimeout(STEP_TIMEOUT_MS * 2, () => sock.destroy(new Error("The mail server did not answer in time.")));
  });
}

/** Wrap an open plain socket in TLS (after STARTTLS), verifying the server's certificate. */
function upgrade(sock: net.Socket, cfg: MailConfig): Promise<tls.TLSSocket> {
  return new Promise((resolve, reject) => {
    const secured = tls.connect({ socket: sock, servername: net.isIP(cfg.host) ? undefined : cfg.host, rejectUnauthorized: true }, () => resolve(secured));
    secured.once("error", reject);
  });
}

/** Short, safe reason for an SMTP refusal (never contains the password). */
function refused(step: string, r: Reply): Error {
  const text = (r.lines[0] ?? "").slice(4).trim().slice(0, 120);
  return new Error(`The mail server refused ${step} (${r.code}${text ? `: ${text}` : ""}).`);
}

const EHLO_NAME = "localhost";

function session(sock: net.Socket) {
  const reader = new Reader(sock);
  return {
    send: (line: string) => void sock.write(line + "\r\n"),
    async expect(codes: number[], step: string): Promise<Reply> {
      const r = await reader.next();
      if (!codes.includes(r.code)) throw refused(step, r);
      return r;
    },
  };
}

async function deliver(cfg: MailConfig, mail: Mail, message: string): Promise<void> {
  let sock = await connect(cfg);
  try {
    let s = session(sock);
    await s.expect([220], "the connection");
    s.send(`EHLO ${EHLO_NAME}`);
    let caps = (await s.expect([250], "EHLO")).lines.join("\n").toUpperCase();

    if (!cfg.implicitTls) {
      if (caps.includes("STARTTLS")) {
        s.send("STARTTLS");
        await s.expect([220], "STARTTLS");
        sock.removeAllListeners("data"); // the TLS layer reads the socket from here on
        sock = await upgrade(sock, cfg);
        s = session(sock);
        s.send(`EHLO ${EHLO_NAME}`);
        caps = (await s.expect([250], "EHLO")).lines.join("\n").toUpperCase();
      } else if (!LOOPBACK.has(cfg.host.toLowerCase())) {
        // Never send the password in clear text across a network.
        throw new Error("The mail server does not offer an encrypted connection, so the password was not sent.");
      }
    }

    if (/AUTH[ =].*\bPLAIN\b/.test(caps)) {
      s.send(`AUTH PLAIN ${Buffer.from(`\0${cfg.user}\0${cfg.pass}`, "utf8").toString("base64")}`);
      await s.expect([235], "the login");
    } else if (/AUTH[ =].*\bLOGIN\b/.test(caps)) {
      s.send("AUTH LOGIN");
      await s.expect([334], "the login");
      s.send(Buffer.from(cfg.user, "utf8").toString("base64"));
      await s.expect([334], "the login");
      s.send(Buffer.from(cfg.pass, "utf8").toString("base64"));
      await s.expect([235], "the login");
    } else {
      throw new Error("The mail server offers no login method we can use (PLAIN or LOGIN).");
    }

    s.send(`MAIL FROM:<${cfg.fromAddress}>`);
    await s.expect([250], "the sender address");
    s.send(`RCPT TO:<${mail.to}>`);
    await s.expect([250, 251], "the recipient address");
    s.send("DATA");
    await s.expect([354], "DATA");
    // Dot-stuff any line that starts with ".", then end with <CRLF>.<CRLF>.
    s.send(message.replace(/^\./gm, "..").replace(/\r\n$/, "") + "\r\n.");
    await s.expect([250], "the message");
    s.send("QUIT");
  } finally {
    sock.destroy();
  }
}

/**
 * Send one email. Never throws: failures come back as { ok:false, error } with a
 * short message that is safe to log.
 */
export async function sendMail(mail: Mail, cfg: MailConfig | null = mailConfig()): Promise<MailResult> {
  if (!cfg) return { ok: false, error: "Email is not set up (SMTP_HOST, SMTP_USER, SMTP_PASS, MAIL_FROM)." };
  let message: string;
  try {
    message = buildMessage(cfg, mail);
  } catch {
    return { ok: false, error: "The email address or subject was not valid." };
  }
  let timer: NodeJS.Timeout | undefined;
  try {
    await Promise.race([
      deliver(cfg, mail, message),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Sending the email took too long.")), TOTAL_TIMEOUT_MS);
      }),
    ]);
    return { ok: true };
  } catch (err) {
    const raw = err instanceof Error ? err.message : "Could not send the email.";
    // Certificate and network errors name the host, never the password; keep it short anyway.
    return { ok: false, error: raw.replace(/\s+/g, " ").slice(0, 200) };
  } finally {
    if (timer) clearTimeout(timer);
  }
}
