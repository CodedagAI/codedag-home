'use client';

import { useCallback, useEffect, useState, type MouseEvent } from 'react';
import {
  NavbarMenu,
  NavbarMenuContent,
  NavbarMenuLink,
  NavbarMenuTrigger,
} from 'fumadocs-ui/layouts/home/navbar';
import Link from 'fumadocs-core/link';
import { useParams, usePathname } from 'next/navigation';
import { Book, Lightbulb, LogIn, Terminal, Workflow } from 'lucide-react';
import { getLinkItems, logo } from '@/lib/layout.shared';
import { CustomHeader, MOBILE_MENU_ITEM_CLASS } from './custom-header';
import { DocsCardArt } from './docs-card-art';
import {
  AuthArea,
  buildSignInHref,
  type AuthAreaSessionSummary,
} from './shared-nav/auth-area';
import { getSharedNavTranslations } from './shared-nav/nav-translations';
import { AccountMenu } from './account-menu';
import { TrackedAnchor } from './tracked-link';
import { i18n, resolveLocale } from '@/lib/i18n';
import { getNavTranslations } from '@/lib/translations';
import { siteConfig } from '@/lib/config';
import { getStartEntry, siteMode, type EntrySource } from '@/lib/site-mode';
import { cn } from '@/lib/cn';

/**
 * 导航栏主按钮的样式：与首屏、收尾的主按钮同一套扁平品牌色（home.css 的 --home-cta*），
 * 三种模式共用，waitlist 的单个按钮和 beta、live 未登录时的第二个按钮都是它
 */
const NAV_CTA_CLASS =
  'inline-flex h-8 items-center whitespace-nowrap rounded-lg bg-home-cta px-3.5 text-sm font-medium text-white antialiased transition-colors hover:bg-home-cta-hover active:bg-home-cta-active focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

/**
 * 窄于 640 时，全站顶栏并排放标题、语言按钮、主行动按钮（或已登录头像）和菜单按钮。
 * 主行动按钮的文案长短随语言和模式差得多，栏宽不够时按语言分档收缩：先缩主按钮字号与内边距，
 * 再缩标题，标题与语言按钮之间至少留出 global.css 给的 8px。
 * 日文 waitlist 最长，390 以下拆成两行；beta / live 文案在 360+ 可单行清爽放下。
 */
const BAR_FIT: Record<string, { title?: string; cta?: string; firstLine?: string }> = {
  en: {
    title: 'max-[359px]:text-[15px]',
    cta: 'max-[424px]:px-2.5 max-[424px]:text-xs max-[359px]:px-2 max-[359px]:text-[11.5px]',
  },
  zh: {
    cta: 'max-[339px]:px-2.5 max-[339px]:text-[13px]',
  },
  ja: {
    title: 'max-[359px]:text-[15px]',
    cta: 'max-[411px]:px-2.5 max-[411px]:text-xs max-[359px]:px-2 max-[359px]:text-[11.5px]',
    firstLine: 'ウェイトリスト',
  },
};

function isPlainLeftClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

/**
 * 追踪当前浏览器的完整页面 URL（用于未登录时 Sign in 的 return_to）。
 * 不使用 useSearchParams，避免影响静态预渲染页面；客户端切页、切语言、
 * 前进后退及锚点变更时自动同步，同页 pushState 另由 AuthArea 的 getReturnTo 兜底。
 */
function useCurrentPageUrl(pathname: string, locale: string): string | undefined {
  const [url, setUrl] = useState<string | undefined>(undefined);

  useEffect(() => {
    const sync = () => {
      setUrl(window.location.href);
    };
    sync();
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, [pathname, locale]);

  return url;
}

/**
 * 导航栏右侧入口，随主页模式变化（见 lib/site-mode.ts）：
 * - waitlist 模式只有一个进入 /waitlist 的按钮，不挂载 AuthArea，也就不向 App 站发请求，点击时上报 cta 事件；
 * - beta 与 live 模式挂载 AuthArea：
 *   - ≥sm 顶栏显示“登录 + 主行动按钮”，登录后切换为 32px 头像下拉菜单；
 *   - <sm 顶栏仅保留高转化主行动按钮（“登录”通过外层回调收入移动端下拉菜单分隔线下方），
 *     登录后同样在顶栏直接展示 32px 头像下拉菜单，与 App 站体验完全一致。
 */
function NavEntry({
  locale,
  source,
  currentUrl,
  getCurrentUrl,
  onSessionChange,
}: {
  locale: string;
  source: EntrySource;
  currentUrl?: string;
  getCurrentUrl?: () => string | undefined;
  onSessionChange?: (state: AuthAreaSessionSummary) => void;
}) {
  const start = getStartEntry(locale, source);
  const fit = BAR_FIT[locale];

  if (siteMode === 'waitlist') {
    const firstLine = fit?.firstLine;
    const isTwoLineJa = Boolean(firstLine && start.label.startsWith(firstLine));
    return (
      <TrackedAnchor
        href={start.href}
        className={cn(
          NAV_CTA_CLASS,
          fit?.cta,
          isTwoLineJa &&
            'max-[389px]:h-9 max-[389px]:flex-col max-[389px]:justify-center max-[389px]:leading-[1.15]',
        )}
        event="cta"
        source={start.source}
      >
        {isTwoLineJa && firstLine ? (
          <>
            <span>{firstLine}</span>
            <span>{start.label.slice(firstLine.length)}</span>
          </>
        ) : (
          start.label
        )}
      </TrackedAnchor>
    );
  }

  return (
    <AuthArea
      appUrl={siteConfig.appUrl}
      locale={locale}
      returnTo={currentUrl}
      getReturnTo={getCurrentUrl}
      signInClassName="max-sm:hidden"
      onSessionChange={onSessionChange}
      secondaryAction={{
        href: start.href,
        label: start.label,
        className: cn(NAV_CTA_CLASS, fit?.cta),
      }}
      renderAvatar={({ user }) => <AccountMenu user={user} locale={locale} />}
    />
  );
}

/**
 * 移动端（<sm）下拉菜单底部的“登录”列表项：仅在 beta / live 模式且未登录时出现，
 * 上方以 1px 分隔线与导航/搜索项区隔，行高、图标和对齐方式与导航项保持一致。
 */
function MobileSignInItem({
  locale,
  sessionLoginUrl,
  returnTo,
  getReturnTo,
}: {
  locale: string;
  sessionLoginUrl?: string;
  returnTo?: string;
  getReturnTo: () => string | undefined;
}) {
  const sharedT = getSharedNavTranslations(locale);
  const [liveOverride, setLiveOverride] = useState<{
    forProp: string | undefined;
    value: string | undefined;
  } | null>(null);

  const effectiveReturnTo =
    liveOverride && liveOverride.forProp === returnTo ? liveOverride.value : returnTo;
  const href = buildSignInHref(siteConfig.appUrl, sessionLoginUrl, effectiveReturnTo);

  const syncLiveReturnTo = () => {
    const latest = getReturnTo();
    if (latest && latest !== effectiveReturnTo) {
      setLiveOverride({ forProp: returnTo, value: latest });
    }
  };

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!isPlainLeftClick(event)) return;
    const latest = getReturnTo();
    if (!latest) return;
    const latestHref = buildSignInHref(siteConfig.appUrl, sessionLoginUrl, latest);
    if (latestHref !== href) {
      event.preventDefault();
      setLiveOverride({ forProp: returnTo, value: latest });
      window.location.assign(latestHref);
    }
  };

  return (
    <div className="sm:hidden" data-mobile-sign-in="">
      <div className="my-2 h-px bg-fd-border" />
      <a
        href={href}
        onPointerEnter={syncLiveReturnTo}
        onFocus={syncLiveReturnTo}
        onClick={handleClick}
        className={MOBILE_MENU_ITEM_CLASS}
      >
        <LogIn />
        {sharedT.signIn}
      </a>
    </div>
  );
}

/**
 * 文档下拉里的小卡。下拉是一张六行的网格：上下两排小卡各占三行（图标、标题、说明），
 * 每张卡片把这三行接过来排自己的内容，所以同一排的标题在一条线上、说明从同一行开始，
 * 不管各自有几行字。左边的概览卡占满六行，标题和说明落在下排小卡的标题行、说明行上。
 */
const MENU_CARD = 'lg:grid lg:grid-rows-subgrid lg:row-span-3';

export function Navbar() {
  const { lang } = useParams<{ lang: string }>();
  const pathname = usePathname();
  // Only add language prefix for non-default languages
  // Default language (en) has no prefix in URL
  const currentLang = resolveLocale(lang);
  const prefix = currentLang !== i18n.defaultLanguage ? `/${currentLang}` : '';
  const currentUrl = useCurrentPageUrl(pathname, currentLang);
  const getCurrentUrl = useCallback(
    () => (typeof window !== 'undefined' ? window.location.href : undefined),
    [],
  );
  const [authSession, setAuthSession] = useState<AuthAreaSessionSummary>({
    loading: true,
    authenticated: false,
  });

  // 检查是否在 docs 子目录下（按完整语言路径段剥离）
  const normalizedPathname = pathname.replace(/^\/(en|zh|ja)(?=\/|$)/, '') || '/';
  const isDocsActive = normalizedPathname.startsWith('/docs');

  // 获取翻译
  const t = getNavTranslations(currentLang);

  // 功能、定价：为站内链接添加语言前缀
  const mainLinks = getLinkItems(currentLang).map((item) => {
    if ('url' in item && item.url && !item.external && !item.url.startsWith('http')) {
      return { ...item, url: `${prefix}${item.url}` };
    }
    return item;
  });

  // Docs 链接（移动端：普通链接格式）
  const docsLinkMobile = {
    on: 'menu' as const,
    text: t.docs,
    url: `${prefix}/docs/introduction/overview`,
    icon: <Book />,
    active: 'nested-url' as const,
  };

  const docsMenuDesktop = {
    type: 'custom' as const,
    on: 'nav' as const,
    children: (
      <NavbarMenu>
        <NavbarMenuTrigger
          className={cn(
            'inline-flex items-center gap-1 p-2 text-home-muted transition-colors hover:text-fd-accent-foreground [&_svg]:size-4',
            isDocsActive && 'font-medium text-home-accent',
          )}
        >
          <Link href={`${prefix}/docs/introduction/overview`}>{t.docs}</Link>
        </NavbarMenuTrigger>
        <NavbarMenuContent>
          <NavbarMenuLink
            href={`${prefix}/docs/introduction/overview`}
            className="lg:col-start-1 lg:row-start-1 lg:row-span-6 lg:grid lg:grid-rows-subgrid"
          >
            {/* 配图占前四行：上排小卡的三行，加下排小卡的图标行。它自己不撑高度，高度由右边的卡片定 */}
            <div className="relative -mx-3 -mt-3 max-lg:aspect-1200/630 lg:row-span-4">
              <DocsCardArt />
            </div>
            <p className="font-medium">{t.docsOverview}</p>
            <p className="text-fd-muted-foreground text-sm">
              {t.docsOverviewDesc}
            </p>
          </NavbarMenuLink>

          <NavbarMenuLink
            href={`${prefix}/docs/concepts/how-it-works`}
            className={`${MENU_CARD} lg:col-start-2 lg:row-start-1`}
          >
            <Book className="bg-fd-primary text-fd-primary-foreground p-1 mb-2 rounded-md" />
            <p className="font-medium">{t.howItWorks}</p>
            <p className="text-fd-muted-foreground text-sm">
              {t.howItWorksDesc}
            </p>
          </NavbarMenuLink>

          <NavbarMenuLink
            href={`${prefix}/docs/guides/writing-workflows`}
            className={`${MENU_CARD} lg:col-start-2 lg:row-start-4`}
          >
            <Workflow className="bg-fd-primary text-fd-primary-foreground p-1 mb-2 rounded-md" />
            <p className="font-medium">{t.writingWorkflows}</p>
            <p className="text-fd-muted-foreground text-sm">
              {t.writingWorkflowsDesc}
            </p>
          </NavbarMenuLink>

          <NavbarMenuLink
            href={`${prefix}/docs/reference/cli`}
            className={`${MENU_CARD} lg:col-start-3 lg:row-start-1`}
          >
            <Terminal className="bg-fd-primary text-fd-primary-foreground p-1 mb-2 rounded-md" />
            <p className="font-medium">{t.cliOverview}</p>
            <p className="text-fd-muted-foreground text-sm">
              {t.cliOverviewDesc}
            </p>
          </NavbarMenuLink>

          <NavbarMenuLink
            href={`${prefix}/docs/introduction/design-philosophy`}
            className={`${MENU_CARD} lg:col-start-3 lg:row-start-4`}
          >
            <Lightbulb className="bg-fd-primary text-fd-primary-foreground p-1 mb-2 rounded-md" />
            <p className="font-medium">{t.designPhilosophy}</p>
            <p className="text-fd-muted-foreground text-sm">
              {t.designPhilosophyDesc}
            </p>
          </NavbarMenuLink>
        </NavbarMenuContent>
      </NavbarMenu>
    ),
  };

  // 全站（首页、定价页与文档页）在 <sm 都把主入口或已登录头像留在顶栏、搜索收进菜单；
  // beta / live 模式未登录时，“登录”放在移动端下拉菜单底部分隔线下方，避免在多语言窄屏上挤爆顶栏。
  const showMobileSignIn =
    siteMode !== 'waitlist' && !authSession.loading && !authSession.authenticated;
  const mobileSignInItem = {
    type: 'custom' as const,
    on: 'menu' as const,
    children: (
      <MobileSignInItem
        locale={currentLang}
        sessionLoginUrl={authSession.loginUrl}
        returnTo={currentUrl}
        getReturnTo={getCurrentUrl}
      />
    ),
  };

  return (
    <CustomHeader
      nav={{
        url: `${prefix}/`,
        title: (
          <>
            {logo}
            <span
              className={cn(
                'text-lg font-medium max-[374px]:text-base',
                BAR_FIT[currentLang]?.title,
              )}
            >
              CodeDAG
            </span>
          </>
        ),
      }}
      layout={isDocsActive ? 'docs' : 'page'}
      entryOnBar
      i18n={true}
      themeSwitch={{ enabled: false }}
      authSlot={
        <NavEntry
          locale={currentLang}
          source="nav"
          currentUrl={currentUrl}
          getCurrentUrl={getCurrentUrl}
          onSessionChange={setAuthSession}
        />
      }
      links={[
        // Features, Pricing
        ...mainLinks,
        // Docs (mobile: simple link)
        docsLinkMobile,
        // Docs (desktop: dropdown menu)
        docsMenuDesktop,
        // <sm 未登录时的登录入口（位于分隔线下方）
        ...(showMobileSignIn ? [mobileSignInItem] : []),
      ]}
    />
  );
}
