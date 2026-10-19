import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import nodemailer from "nodemailer";
import { config } from "../config.js";

let counter = 0;
let smtpTransport = null;

async function writeMailFile({ to, subject, text, html }) {
  await mkdir(config.mail.dir, { recursive: true });
  counter += 1;
  const name = `${Date.now()}-${String(counter).padStart(6, "0")}-${randomUUID()}.json`;
  const mail = { to, subject, text, html, sentAt: new Date().toISOString() };
  await writeFile(path.join(config.mail.dir, name), JSON.stringify(mail, null, 2), "utf8");
}

function getSmtpTransport() {
  if (!smtpTransport) {
    const { host, port, user, pass } = config.mail.smtp;
    smtpTransport = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
  }
  return smtpTransport;
}

export async function sendMail({ to, subject, text, html }) {
  if (config.mail.transport === "file") {
    await writeMailFile({ to, subject, text, html });
    return;
  }
  await getSmtpTransport().sendMail({ from: config.mail.from, to, subject, text, html });
}
