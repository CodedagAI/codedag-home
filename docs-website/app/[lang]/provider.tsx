'use client';

import { FrameworkProvider, type Framework } from 'fumadocs-core/framework';
import { RootProvider } from 'fumadocs-ui/provider/base';
import { defineI18nUI } from 'fumadocs-ui/i18n';
import { i18n } from '@/lib/i18n';
import type { ReactNode } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, usePathname, useRouter } from 'next/navigation';
import { TooltipProvider } from '@radix-ui/react-tooltip';

const DEFAULT_LOCALE_PREFIX = `/${i18n.defaultLanguage}`;

/**
 * 默认语言（en）对外隐藏语言前缀（/docs/...），但静态预渲染时 Next.js 的内部路径带 /en 前缀。
 * 在这里统一去掉默认语言前缀，使 Fumadocs 侧边栏、目录与面包屑在 SSG 与浏览器水合时读到同一 pathname。
 */
function useNormalizedPathname(): string {
  const pathname = usePathname();
  if (pathname === DEFAULT_LOCALE_PREFIX) return '/';
  if (pathname.startsWith(`${DEFAULT_LOCALE_PREFIX}/`)) {
    return pathname.slice(DEFAULT_LOCALE_PREFIX.length);
  }
  return pathname;
}

export function DocsFrameworkProvider({ children }: { children: ReactNode }) {
  return (
    <FrameworkProvider
      usePathname={useNormalizedPathname}
      useRouter={useRouter}
      useParams={useParams}
      Link={Link as unknown as Framework['Link']}
      Image={Image as unknown as Framework['Image']}
    >
      {children}
    </FrameworkProvider>
  );
}

const SearchDialog = dynamic(() => import('@/components/search'), {
  ssr: false,
});

const { provider } = defineI18nUI(i18n, {
  translations: {
    en: {
      displayName: 'English',
    },
    zh: {
      displayName: '中文',
      search: '搜索文档',
      searchNoResult: '没有找到结果',
      toc: '目录',
      tocNoHeadings: '没有标题',
      lastUpdate: '最后更新',
      chooseTheme: '选择主题',
      nextPage: '下一页',
      previousPage: '上一页',
      chooseLanguage: '选择语言',
    },
    ja: {
      displayName: '日本語',
      search: '検索',
      searchNoResult: '結果が見つかりません',
      toc: '目次',
      tocNoHeadings: '見出しなし',
      lastUpdate: '最終更新',
      chooseTheme: 'テーマを選択',
      nextPage: '次のページ',
      previousPage: '前のページ',
      chooseLanguage: '言語を選択',
    },
  },
});

export function I18nProvider({
  lang,
  children,
}: {
  lang: string;
  children: ReactNode;
}) {
  return (
    <RootProvider
      i18n={provider(lang)}
      search={{
        SearchDialog,
      }}
    >
      <TooltipProvider>{children}</TooltipProvider>
    </RootProvider>
  );
}
