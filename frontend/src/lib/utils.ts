import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const locale = (lang: string) => (lang.startsWith("hi") ? "hi-IN" : "en-IN");

export function fmtMoney(amount: number, currency: string, lang = "en") {
  return new Intl.NumberFormat(locale(lang), { style: "currency", currency, maximumFractionDigits: 2 }).format(amount);
}
export function fmtNum(n: number, lang = "en", digits = 2) {
  return new Intl.NumberFormat(locale(lang), { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(n);
}
export function fmtDate(iso: string, lang = "en") {
  return new Intl.DateTimeFormat(locale(lang), { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso + (iso.endsWith("Z") ? "" : "Z")));
}
