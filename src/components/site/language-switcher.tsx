"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Globe, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useI18n } from "@/lib/i18n/client";
import { locales, localeMeta, type Locale } from "@/lib/i18n/config";
import { setLocaleAction } from "@/lib/i18n/actions";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({ className, compact = false }: { className?: string; compact?: boolean }) {
  const { locale, m } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function change(next: string) {
    if (next === locale) return;
    startTransition(async () => {
      await setLocaleAction(next);
      router.refresh();
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={cn("gap-1.5 font-medium", className)}
          aria-label={`${m.common.language}: ${localeMeta[locale].nativeName}`}
          data-testid="language-switcher"
        >
          {pending ? <Loader2 className="animate-spin" /> : <Globe />}
          <span className={cn(compact && "sr-only sm:not-sr-only")}>{localeMeta[locale].nativeName}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>{m.common.language}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={locale} onValueChange={change}>
          {locales.map((l: Locale) => (
            <DropdownMenuRadioItem key={l} value={l} lang={localeMeta[l].htmlLang} data-testid={`locale-${l}`}>
              <span>{localeMeta[l].nativeName}</span>
              {l !== "en" && <span className="ml-auto pr-2 text-xs text-muted-foreground">{localeMeta[l].englishName}</span>}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
