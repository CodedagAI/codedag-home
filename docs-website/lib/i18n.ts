import { defineI18n } from 'fumadocs-core/i18n';

export const i18n = defineI18n({
  defaultLanguage: 'en',
  languages: ['en', 'zh', 'ja'],
  hideLocale: 'default-locale',
});

export type Locale = (typeof i18n.languages)[number];

export function isSupportedLocale(lang: string): lang is Locale {
  return (i18n.languages as readonly string[]).includes(lang);
}

export function resolveLocale(lang?: string): Locale {
  return lang && isSupportedLocale(lang) ? lang : i18n.defaultLanguage;
}

export function generateLocaleStaticParams(): { lang: Locale }[] {
  return i18n.languages.map((lang) => ({ lang }));
}
