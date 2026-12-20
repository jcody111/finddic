"use client";

import React, { useEffect } from "react";
import { ThemeProvider } from "next-themes";
import { NextIntlClientProvider } from "next-intl";
import { messagesByLocale } from "@lexora/i18n";
import { useLexoraStore } from "@/store/use-lexora-store";

export function AppProviders({ children }: { children: React.ReactNode }) {
  const init = useLexoraStore((s) => s.init);
  const locale = useLexoraStore((s) => s.locale);

  useEffect(() => {
    void init();
  }, [init]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "fa" ? "rtl" : "ltr";
  }, [locale]);

  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <NextIntlClientProvider
        locale={locale}
        messages={messagesByLocale[locale]}
        timeZone="UTC"
      >
        {children}
      </NextIntlClientProvider>
    </ThemeProvider>
  );
}
