import type { Locale } from "@/lib/i18n";

// Kept apart from pages.ts: the error boundary is a Client Component, so whatever it imports ships
// to the browser on every page.
const ru = {
  eyebrow: "Ошибка",
  heroTitle: "Что-то пошло не так",
  heroDescription:
    "Страницу не удалось загрузить. Попробуйте еще раз или вернитесь на главную. Если ошибка повторится, напишите нам.",
  retryLabel: "Попробовать еще раз",
  homeLabel: "На главную",
};

const en: typeof ru = {
  eyebrow: "Error",
  heroTitle: "Something went wrong",
  heroDescription:
    "The page could not be loaded. Try again or go back to the home page. If the error persists, get in touch with us.",
  retryLabel: "Try again",
  homeLabel: "Go to home page",
};

export const errorPageContent: Record<Locale, typeof ru> = { ru, en };
