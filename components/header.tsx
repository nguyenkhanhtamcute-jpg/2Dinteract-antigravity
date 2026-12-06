"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Menu, Mic, Moon, Sun, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AccountMenu } from "@/components/account-menu";
import { useAuth } from "@/components/auth-provider";
import { useLanguage } from "@/components/language-provider";
import { LANGS } from "@/lib/i18n";

const allLinks = [
  { href: "/", key: "home", private: false },
  { href: "/practice", key: "practice", private: true },
  { href: "/history", key: "history", private: true },
  { href: "/criteria", key: "criteria", private: false },
  { href: "/settings", key: "settings", private: false },
] as const;

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const { t } = useLanguage();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return <Button variant="ghost" size="icon" aria-label={t.nav.theme} />;
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={t.nav.theme}
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className="rounded-full"
    >
      {resolvedTheme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </Button>
  );
}

/** Two-letter EN / VI switch; the full picker lives in Settings. */
function LanguageToggle() {
  const { lang, setLang, t } = useLanguage();
  return (
    <div
      role="radiogroup"
      aria-label={t.nav.language}
      className="inline-flex h-9 items-center rounded-full border bg-card p-0.5"
    >
      {LANGS.map((option) => {
        const active = lang === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={option.label}
            lang={option.value}
            onClick={() => setLang(option.value)}
            className={`h-full cursor-pointer rounded-full px-2.5 text-xs font-semibold transition-colors ${
              active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {option.short}
          </button>
        );
      })}
    </div>
  );
}

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { user, available } = useAuth();
  const { t } = useLanguage();
  // Practice and History need an account, so guests only see public pages.
  const links = allLinks.filter((link) => !link.private || user || !available);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 rounded-full" aria-label={t.nav.homeAria}>
          <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-primary text-primary-foreground">
            <Mic className="h-[18px] w-[18px]" strokeWidth={2.25} />
          </span>
          <span className="hidden text-[17px] font-bold tracking-tight text-foreground min-[400px]:inline">
            2D<span className="text-primary">interact</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
                  active ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t.nav[link.key]}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5">
          <AccountMenu />
          <LanguageToggle />
          <ThemeToggle />
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full md:hidden"
            aria-label={t.nav.menu}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-border/70 bg-background px-4 pb-4 pt-2 md:hidden">
          {links.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`block rounded-md px-3 py-3 text-[15px] font-medium transition-colors ${
                  active
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                }`}
              >
                {t.nav[link.key]}
              </Link>
            );
          })}
        </nav>
      )}
    </header>
  );
}
