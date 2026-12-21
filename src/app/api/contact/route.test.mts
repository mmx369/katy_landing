import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { beforeEach, mock, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

import { commonContent } from "../../../data/common.ts";
import { consentVersion } from "../../../data/legal.ts";

// The installed @types/node (v20) predates module.registerHooks (Node 22.15+).
declare module "node:module" {
  interface ResolveResult {
    url: string;
    shortCircuit?: boolean;
  }

  export function registerHooks(hooks: {
    resolve: (
      specifier: string,
      context: unknown,
      nextResolve: (specifier: string, context?: unknown) => ResolveResult,
    ) => ResolveResult;
  }): unknown;
}

type SendMail = (message: unknown) => Promise<unknown>;

const SEND_MAIL_KEY = Symbol.for("contact-route-test.sendMail");
const globalSlot = globalThis as typeof globalThis & { [SEND_MAIL_KEY]?: SendMail };

const nodemailerStubUrl = `data:text/javascript,${encodeURIComponent(`
  const key = Symbol.for("contact-route-test.sendMail");
  export default {
    createTransport: () => ({ sendMail: (message) => globalThis[key](message) }),
  };
`)}`;

const srcRoot = fileURLToPath(new URL("../../../", import.meta.url));

// The route is written for the Next bundler: "@/" aliases, extensionless imports, "next/server".
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "nodemailer") {
      return { url: nodemailerStubUrl, shortCircuit: true };
    }
    if (specifier === "next/server") {
      return nextResolve("next/server.js", context);
    }
    if (specifier.startsWith("@/")) {
      const basePath = `${srcRoot}${specifier.slice(2)}`;
      const filePath = existsSync(`${basePath}.ts`) ? `${basePath}.ts` : basePath;
      return { url: pathToFileURL(filePath).href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

Object.assign(process.env, {
  SMTP_HOST: "smtp.test.invalid",
  SMTP_PORT: "587",
  SMTP_USER: "user@test.invalid",
  SMTP_PASS: "test-password",
  CONTACT_RECEIVER_EMAIL: "inbox@test.invalid",
});

const { POST } = await import("./route.ts");

const messages = commonContent.ru.api;
const sendMail = mock.fn<SendMail>(async () => ({}));
globalSlot[SEND_MAIL_KEY] = sendMail;

let ipCounter = 0;

beforeEach(() => {
  sendMail.mock.resetCalls();
});

function uniqueIp() {
  ipCounter += 1;
  return `203.0.113.${ipCounter}`;
}

function validPayload(overrides: Record<string, unknown> = {}) {
  return {
    variant: "request",
    name: "Анна",
    company: "",
    task: "Нужно исследование рынка детских товаров",
    contact: "anna@example.com",
    consent: true,
    consentVersion,
    ...overrides,
  };
}

function postContact(ip: string, body: string) {
  return POST(
    new Request("http://localhost/api/contact", {
      method: "POST",
      headers: { "content-type": "application/json", "x-real-ip": ip },
      body,
    }),
  );
}

async function readError(response: Response) {
  return ((await response.json()) as { error?: string }).error;
}

test("невалидный JSON отклоняется как некорректный формат, а не как сбой отправки", async () => {
  const response = await postContact(uniqueIp(), "{not json");

  assert.equal(response.status, 400);
  assert.equal(await readError(response), messages.badPayload);
  assert.equal(sendMail.mock.callCount(), 0);
});

test("без согласия заявка не отправляется", async () => {
  const response = await postContact(uniqueIp(), JSON.stringify(validPayload({ consent: false })));

  assert.equal(response.status, 400);
  assert.equal(await readError(response), messages.consentRequired);
  assert.equal(sendMail.mock.callCount(), 0);
});

test("устаревшая версия согласия отклоняется с 409", async () => {
  const response = await postContact(
    uniqueIp(),
    JSON.stringify(validPayload({ consentVersion: "2000-01-01" })),
  );

  assert.equal(response.status, 409);
  assert.equal(await readError(response), messages.consentOutdated);
  assert.equal(sendMail.mock.callCount(), 0);
});

test("заполненный honeypot получает успешный ответ без отправки письма", async () => {
  const response = await postContact(
    uniqueIp(),
    JSON.stringify(validPayload({ companyWebsite: "https://spam.example" })),
  );

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true });
  assert.equal(sendMail.mock.callCount(), 0);
});

test("после сбоя SMTP повтор той же заявки доставляется, а не отклоняется как дубликат", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  const ip = uniqueIp();
  const body = JSON.stringify(validPayload({ task: "Повторная отправка после сбоя почтового сервера" }));
  const consoleError = t.mock.method(console, "error", () => {});

  sendMail.mock.mockImplementationOnce(async () => {
    throw Object.assign(new Error("Connection timeout"), { code: "ETIMEDOUT" });
  });
  const failed = await postContact(ip, body);
  assert.equal(failed.status, 500);
  assert.equal(await readError(failed), messages.sendFailed);
  assert.ok(consoleError.mock.callCount() > 0);

  t.mock.timers.tick(10_000);
  const retried = await postContact(ip, body);

  assert.equal(retried.status, 200);
  assert.deepEqual(await retried.json(), { ok: true });
  assert.equal(sendMail.mock.callCount(), 2);
});

test("после успешной отправки та же заявка отклоняется как дубликат", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  const ip = uniqueIp();
  const body = JSON.stringify(validPayload({ task: "Оценка спроса на рынке бытовой техники" }));

  const delivered = await postContact(ip, body);
  assert.equal(delivered.status, 200);

  t.mock.timers.tick(10_000);
  const resubmitted = await postContact(ip, body);

  assert.equal(resubmitted.status, 429);
  assert.equal(await readError(resubmitted), messages.duplicate);
  assert.equal(sendMail.mock.callCount(), 1);
});
