/**
 * 【两站共享拷贝】公开站与 App 站各存一份本文件，内容逐字节相同，修改时两份一起改。
 *
 * 导航栏登录区（纯 React + Tailwind，不依赖 fumadocs / shadcn）：
 * 挂载后 fetch(appUrl + "/api/public/session", { credentials: "include" })，
 * 未登录显示 Sign in + Get Started，已登录显示头像（img / 首字母 fallback）。
 * 不传 renderAvatar 时头像链接到 App 站的首页；公开站的导航栏通过
 * renderAvatar 组合插槽包上头像菜单。App 站的控制台在服务端取得登录状态，不挂载
 * AuthArea，只用这里的 AuthAvatar 画头像。
 *
 * 颜色只用两站都定义的 brand token（--color-brand*）与中性色 Tailwind
 * 类，深浅主题跟随各站的 .dark class。两站要保持一致的事项见同目录的 README.md。
 */
"use client";

import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";

import { getSharedNavTranslations } from "./nav-translations";

export interface AuthAreaUser {
  name?: string;
  email?: string;
  image?: string;
}

/** GET /api/public/session 的最小响应形状（只含展示字段） */
interface PublicSessionState {
  authenticated: boolean;
  user?: AuthAreaUser;
  login_url?: string;
}

export interface AuthAreaSessionSummary {
  loading: boolean;
  authenticated: boolean;
  loginUrl?: string;
}

export interface AuthAreaProps {
  /** app 站基地址（公开站传 NEXT_PUBLIC_APP_URL；与 app 站同源时传 ""） */
  appUrl: string;
  /** 文案语言（en / zh / ja），缺省 en */
  locale?: string;
  /**
   * 组合插槽：登录后头像的自定义渲染（公开站用它包头像菜单）。
   * 缺省渲染一个链接到 App 站首页的头像。
   */
  renderAvatar?: (props: { user: AuthAreaUser }) => ReactNode;
  /**
   * 替换未登录时第二个按钮的目标、文案与样式（公开站按主页模式传入：
   * 内测时指向 Waitlist，正式开放后指向 App 账号入口；className 让它与
   * 站内其他主按钮同一套样式）。不传时为 Get Started → appUrl + "/login"
   * （App 唯一的账号入口，新用户与已有用户都从这里登录），样式为扁平
   * 品牌色（bg-brand，两站都定义了这个变量）。
   */
  secondaryAction?: { href: string; label: string; className?: string };
  /**
   * 未登录点击 Sign in 后的返回地址（公开站传入当前页面完整 URL）。
   * 不传时沿用服务端返回的 login_url 或 appUrl + "/login"。
   */
  returnTo?: string;
  /**
   * 交互时按需读取最新页面 URL（例如同页锚点切换后在悬停、聚焦或点击时同步）。
   */
  getReturnTo?: () => string | undefined;
  /**
   * 附加到未登录“登录”链接的样式类（例如公开站移动端顶栏用 `max-sm:hidden`
   * 将“登录”收入下拉菜单，只在栏上保留主行动按钮）。
   */
  signInClassName?: string;
  /**
   * 会话探测状态回调，供外层导航在不重复请求 `/api/public/session` 的前提下
   * 同步移动端菜单里的登录项显隐。
   */
  onSessionChange?: (state: AuthAreaSessionSummary) => void;
  /**
   * 容器排布模式：bar（默认）用于顶栏固定高度，inline 用于移动端抽屉内自动高度平铺。
   */
  layout?: "bar" | "inline";
  className?: string;
}

const SESSION_TIMEOUT_MS = 5000;
const RELATIVE_BASE = "https://relative-check.invalid";

function hasForbiddenUrlChars(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || (code >= 0x7f && code <= 0x9f) || code === 0x5c) {
      return true;
    }
  }
  return false;
}

function cls(...parts: Array<string | undefined | false>): string {
  return parts.filter(Boolean).join(" ");
}

function resolveSafeLoginBase(
  appUrl: string,
  sessionLoginUrl: string | undefined,
): string {
  const fallback = `${appUrl}/login`;
  if (
    !sessionLoginUrl ||
    sessionLoginUrl !== sessionLoginUrl.trim() ||
    hasForbiddenUrlChars(sessionLoginUrl)
  ) {
    return fallback;
  }

  if (appUrl === "") {
    if (!sessionLoginUrl.startsWith("/") || sessionLoginUrl.startsWith("//")) {
      return fallback;
    }
    try {
      const parsed = new URL(sessionLoginUrl, RELATIVE_BASE);
      if (
        parsed.origin !== RELATIVE_BASE ||
        parsed.username !== "" ||
        parsed.password !== ""
      ) {
        return fallback;
      }
      return sessionLoginUrl;
    } catch {
      return fallback;
    }
  }

  try {
    const appOrigin = new URL(appUrl).origin;
    const parsed = new URL(sessionLoginUrl);
    if (
      (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
      parsed.origin !== appOrigin ||
      parsed.username !== "" ||
      parsed.password !== ""
    ) {
      return fallback;
    }
    return parsed.toString();
  } catch {
    return fallback;
  }
}

export function buildSignInHref(
  appUrl: string,
  sessionLoginUrl: string | undefined,
  returnTo: string | undefined,
): string {
  const baseHref = resolveSafeLoginBase(appUrl, sessionLoginUrl);
  if (!returnTo) {
    return baseHref;
  }
  try {
    if (baseHref.startsWith("/")) {
      const parsed = new URL(baseHref, RELATIVE_BASE);
      parsed.searchParams.delete("returnTo");
      parsed.searchParams.set("return_to", returnTo);
      return `${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
    const parsed = new URL(baseHref);
    parsed.searchParams.delete("returnTo");
    parsed.searchParams.set("return_to", returnTo);
    return parsed.toString();
  } catch {
    return `${appUrl}/login?return_to=${encodeURIComponent(returnTo)}`;
  }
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

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

/** 头像圆片：有 image 用 img，否则名字/邮箱首字母 fallback（品牌紫底） */
export function AuthAvatar({
  user,
  className,
}: {
  user: AuthAreaUser;
  className?: string;
}) {
  const initialSource = (user.name ?? "").trim() || (user.email ?? "").trim();
  const initial = initialSource ? initialSource.charAt(0).toUpperCase() : "?";

  if (user.image) {
    // 用原生 img 而非 next/image：共享组件零框架依赖，且头像域名不可枚举
    return (
      <img
        src={user.image}
        alt=""
        referrerPolicy="no-referrer"
        className={cls("size-8 shrink-0 rounded-full object-cover", className)}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cls(
        "flex size-8 shrink-0 select-none items-center justify-center rounded-full bg-brand-secondary text-sm font-semibold text-brand-secondary-foreground",
        className,
      )}
    >
      {initial}
    </span>
  );
}

export function AuthArea({
  appUrl,
  locale = "en",
  renderAvatar,
  secondaryAction,
  returnTo,
  getReturnTo,
  signInClassName,
  onSessionChange,
  layout = "bar",
  className,
}: AuthAreaProps) {
  const t = getSharedNavTranslations(locale);
  const [session, setSession] = useState<PublicSessionState | null>(null);
  const [loading, setLoading] = useState(true);
  const [liveOverride, setLiveOverride] = useState<{
    forProp: string | undefined;
    value: string | undefined;
  } | null>(null);
  const onSessionChangeRef = useRef(onSessionChange);

  useEffect(() => {
    onSessionChangeRef.current = onSessionChange;
  }, [onSessionChange]);

  useEffect(() => {
    onSessionChangeRef.current?.({
      loading,
      authenticated: Boolean(session?.authenticated && session.user),
      loginUrl: session?.login_url,
    });
  }, [loading, session]);

  useEffect(() => {
    const controller = new AbortController();
    let unmounted = false;
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, SESSION_TIMEOUT_MS);

    fetch(`${appUrl}/api/public/session`, {
      credentials: "include",
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (res) =>
        res.ok ? ((await res.json()) as PublicSessionState) : null,
      )
      .catch(() => null)
      .then((data) => {
        clearTimeout(timeoutId);
        if (unmounted) return;
        setSession(data);
        setLoading(false);
      });

    return () => {
      unmounted = true;
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [appUrl]);

  const inline = layout === "inline";

  // 加载中：骨架占位（bar 高度恒为 h-8，inline 按流式高度占位，避免跳动）
  if (loading) {
    return (
      <div
        role="status"
        aria-label={t.loadingAccount}
        className={cls(
          inline ? "flex min-h-8 items-center gap-2" : "flex h-8 items-center gap-2",
          className,
        )}
      >
        {renderAvatar ? (
          // 调用方自己渲染头像时，骨架取头像形状
          <span className="size-8 animate-pulse rounded-full bg-neutral-500/20 motion-reduce:animate-none" />
        ) : (
          <>
            <span className="h-8 w-14 animate-pulse rounded-lg bg-neutral-500/20 motion-reduce:animate-none" />
            <span className="h-8 w-24 animate-pulse rounded-lg bg-neutral-500/20 motion-reduce:animate-none" />
          </>
        )}
      </div>
    );
  }

  // 已登录：头像（缺省链接到 App 站的首页；公开站用 renderAvatar 包下拉菜单或移动端平铺区）
  if (session?.authenticated && session.user) {
    return (
      <div
        className={cls(
          inline ? "flex w-full flex-col" : "flex h-8 shrink-0 items-center",
          className,
        )}
      >
        {renderAvatar ? (
          renderAvatar({ user: session.user })
        ) : (
          <a
            href={`${appUrl}/`}
            aria-label={t.account}
            title={session.user.email}
            // shrink-0：img 的 max-width:100% 让它对最小宽度没有贡献，容器一紧头像就会被压扁
            className={cls("shrink-0 rounded-full", focusRing)}
          >
            <AuthAvatar user={session.user} />
          </a>
        )}
      </div>
    );
  }

  // 未登录（含请求失败与超时的降级）：Sign in + Get Started
  const effectiveReturnTo =
    liveOverride && liveOverride.forProp === returnTo
      ? liveOverride.value
      : returnTo;
  const loginUrl = buildSignInHref(appUrl, session?.login_url, effectiveReturnTo);

  const syncLiveReturnTo = () => {
    if (!getReturnTo) return;
    const latest = getReturnTo();
    if (latest && latest !== effectiveReturnTo) {
      setLiveOverride({ forProp: returnTo, value: latest });
    }
  };

  const handleSignInClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!getReturnTo || !isPlainLeftClick(event)) return;
    const latest = getReturnTo();
    if (!latest) return;
    const latestHref = buildSignInHref(appUrl, session?.login_url, latest);
    if (latestHref !== loginUrl) {
      event.preventDefault();
      setLiveOverride({ forProp: returnTo, value: latest });
      window.location.assign(latestHref);
    }
  };

  return (
    <div
      className={cls(
        inline ? "flex flex-wrap items-center gap-2" : "flex h-8 items-center gap-2",
        className,
      )}
    >
      <a
        href={loginUrl}
        onPointerEnter={syncLiveReturnTo}
        onFocus={syncLiveReturnTo}
        onClick={handleSignInClick}
        className={cls(
          "inline-flex h-8 items-center whitespace-nowrap rounded-lg px-2.5 text-sm font-medium text-neutral-600 transition-colors hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-white",
          focusRing,
          signInClassName,
        )}
      >
        {t.signIn}
      </a>
      <a
        href={secondaryAction?.href ?? `${appUrl}/login`}
        className={cls(
          secondaryAction?.className ??
            "inline-flex h-8 items-center whitespace-nowrap rounded-lg bg-brand px-3.5 text-sm font-medium text-brand-foreground transition-opacity hover:opacity-90",
          focusRing,
        )}
      >
        {secondaryAction?.label ?? t.getStarted}
      </a>
    </div>
  );
}
