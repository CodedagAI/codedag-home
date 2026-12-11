'use client';

import {
  useCallback,
  useEffect,
  useState,
  type ComponentType,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { usePathname } from 'next/navigation';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { LayoutDashboard, LogOut } from 'lucide-react';
import { AuthAvatar, type AuthAreaUser } from './shared-nav/auth-area';
import { getSharedNavTranslations } from './shared-nav/nav-translations';
import { useHoverMenu } from './shared-nav/use-hover-menu';
import { siteConfig } from '@/lib/config';
import { cn } from '@/lib/cn';

// 不写 outline-none：Tailwind v4 里它会把 --tw-outline-style 设为 none，
// 连带让 focus-visible:outline-2 画不出来
const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';

function buildSignOutHref(appUrl: string, pageUrl?: string): string {
  if (!pageUrl) {
    return `${appUrl}/logout`;
  }
  return `${appUrl}/logout?return_to=${encodeURIComponent(pageUrl)}`;
}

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
 * 公开站登录后的头像菜单（beta、live 模式）。头像的画法、开合方式与用词和 App 站的
 * 头像菜单相同（约定见 ./shared-nav/README.md 第 5 项）：鼠标悬停即展开，点击、
 * Enter 也能展开，方向键选项。桌面、平板与移动端顶栏均直接展示头像并复用本下拉菜单，
 * 保持两站登录后体验一致。菜单项通向 App 站：控制台（App 站的首页，登录后落到
 * 用量页），以及退出登录。
 *
 * 退出不在公开站上直接调 App 的接口（会话 Cookie 属于 App 站，跨站调用要放开 CORS 与
 * 可信来源），而是整页进入 App 的 /logout 页：那里在同站内退出，再按 return_to 回到当前页。
 * return_to 由 App 校验来源，只接受公开站与 App 自己的地址。
 */
export function AccountMenu({
  user,
  locale,
}: {
  user: AuthAreaUser;
  locale: string;
}) {
  const t = getSharedNavTranslations(locale);
  const appUrl = siteConfig.appUrl;
  const pathname = usePathname();
  const { open, setOpen, triggerProps, contentProps } = useHoverMenu();
  // 服务端渲染时没有 location，先给不带 return_to 的地址，挂载及后续导航后再同步当前完整页
  const [signOutHref, setSignOutHref] = useState(`${appUrl}/logout`);

  const syncSignOutHref = useCallback(() => {
    if (typeof window === 'undefined') return;
    const next = buildSignOutHref(appUrl, window.location.href);
    setSignOutHref((prev) => (prev === next ? prev : next));
  }, [appUrl]);

  useEffect(() => {
    syncSignOutHref();
  }, [syncSignOutHref, pathname, locale, open]);

  useEffect(() => {
    window.addEventListener('popstate', syncSignOutHref);
    window.addEventListener('hashchange', syncSignOutHref);
    return () => {
      window.removeEventListener('popstate', syncSignOutHref);
      window.removeEventListener('hashchange', syncSignOutHref);
    };
  }, [syncSignOutHref]);

  const handleSignOutClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!isPlainLeftClick(event) || typeof window === 'undefined') return;
    const latestHref = buildSignOutHref(appUrl, window.location.href);
    if (latestHref !== signOutHref) {
      event.preventDefault();
      setSignOutHref(latestHref);
      window.location.assign(latestHref);
    }
  };

  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen} modal={false}>
      <DropdownMenu.Trigger
        aria-label={t.account}
        title={user.email}
        className={cn('shrink-0 rounded-full', focusRing)}
        {...triggerProps}
      >
        <AuthAvatar user={user} />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="z-50 min-w-56 rounded-lg border bg-fd-popover p-1 text-fd-popover-foreground shadow-md outline-none data-[state=open]:animate-fd-popover-in data-[state=closed]:animate-fd-popover-out origin-[--radix-dropdown-menu-content-transform-origin]"
          {...contentProps}
        >
          <DropdownMenu.Label className="px-2 py-1.5 font-normal">
            <span className="block truncate text-sm font-medium">
              {user.name?.trim() || t.account}
            </span>
            <span className="block truncate text-xs text-fd-muted-foreground">
              {user.email}
            </span>
          </DropdownMenu.Label>
          <DropdownMenu.Separator className="my-1 h-px bg-fd-border" />
          <MenuLink href={`${appUrl}/`} icon={LayoutDashboard}>
            {t.dashboard}
          </MenuLink>
          <DropdownMenu.Separator className="my-1 h-px bg-fd-border" />
          <MenuLink
            href={signOutHref}
            icon={LogOut}
            onPointerEnter={syncSignOutHref}
            onFocus={syncSignOutHref}
            onClick={handleSignOutClick}
          >
            {t.signOut}
          </MenuLink>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function MenuLink({
  href,
  icon: Icon,
  children,
  onPointerEnter,
  onFocus,
  onClick,
}: {
  href: string;
  icon: ComponentType<{ className?: string }>;
  children: ReactNode;
  onPointerEnter?: () => void;
  onFocus?: () => void;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  // 都是离开公开站的地址（App 站），用原生链接，不走客户端路由
  return (
    <DropdownMenu.Item asChild>
      <a
        href={href}
        onPointerEnter={onPointerEnter}
        onFocus={onFocus}
        onClick={onClick}
        className="flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none transition-colors data-highlighted:bg-fd-accent data-highlighted:text-fd-accent-foreground"
      >
        <Icon className="size-4 text-fd-muted-foreground" />
        {children}
      </a>
    </DropdownMenu.Item>
  );
}
