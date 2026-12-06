import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import hi from "./hi";

// English strings live inline as defaults: t("key", "English text"). Hindi overrides live in hi.ts.
i18n.use(initReactI18next).init({
  resources: { hi: { translation: hi } },
  lng: localStorage.getItem("lang") || "en",
  fallbackLng: "en",
  interpolation: { escapeValue: false }, // React escapes output
});
i18n.on("languageChanged", (l) => { localStorage.setItem("lang", l); document.documentElement.lang = l; });
export default i18n;
