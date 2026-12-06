import { Globe, Moon, Sun, Monitor } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/context/ThemeContext";
import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const { t } = useTranslation();
  const next = theme === "light" ? "dark" : theme === "dark" ? "system" : "light";
  const Icon = theme === "light" ? Sun : theme === "dark" ? Moon : Monitor;
  return (
    <Button variant="ghost" size="icon" onClick={() => setTheme(next)} aria-label={`${t("common.theme", "Change theme")} (${theme})`} title={`Theme: ${theme}`}>
      <Icon className="h-4 w-4" />
    </Button>
  );
}

export function LanguageSwitcher() {
  const { i18n } = useTranslation();
  return (
    <label className="flex items-center gap-1 text-sm">
      <Globe className="h-4 w-4 text-muted-foreground" aria-hidden />
      <span className="sr-only">Language</span>
      <select value={i18n.language.startsWith("hi") ? "hi" : "en"} onChange={(e) => i18n.changeLanguage(e.target.value)}
        className="rounded-md border border-border bg-background px-1.5 py-1 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <option value="en">EN</option>
        <option value="hi">हिं</option>
      </select>
    </label>
  );
}
