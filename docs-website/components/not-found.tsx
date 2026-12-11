'use client';

import Link from 'fumadocs-core/link';
import { useI18n } from 'fumadocs-ui/contexts/i18n';
import { cn } from '@/lib/cn';
import { buttonVariants } from 'fumadocs-ui/components/ui/button';
import { i18n, resolveLocale } from '@/lib/i18n';
import { getNotFoundTranslations } from '@/lib/translations';

export interface NotFoundProps {
  /** 当前语言；未传入时从根布局提供的 I18nContext 读取 */
  locale?: string;
}

export function NotFound({ locale }: NotFoundProps) {
  const { locale: contextLocale } = useI18n();
  const resolvedLocale = resolveLocale(locale ?? contextLocale);
  const t = getNotFoundTranslations(resolvedLocale);
  const homeHref =
    resolvedLocale === i18n.defaultLanguage ? '/' : `/${resolvedLocale}`;

  return (
    <div
      data-not-found
      className="flex flex-col items-center justify-center text-center gap-4 flex-1 p-8"
    >
      <h1 className="text-4xl font-bold font-mono">{t.title}</h1>
      <div className="w-full border border-fd-foreground/50 border-dashed p-4 max-w-[400px]">
        <div>
          <p className="mb-2">{t.pageNotFound}</p>
          <Link
            href={homeHref}
            className={cn(buttonVariants({ variant: 'secondary' }))}
          >
            {t.returnToHome}
          </Link>
        </div>
      </div>
    </div>
  );
}
