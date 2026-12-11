import { Callout } from 'fumadocs-ui/components/callout';
import { TrackedAnchor } from '@/components/tracked-link';
import { getStartEntry, siteMode } from '@/lib/site-mode';
import { getDocsPageTranslations } from '@/lib/translations/docs-page';

/**
 * 文档页标题下方的内测提示：
 * - waitlist 模式：内测尚未开始、登录需要邀请，附加入 Waitlist 入口；
 * - beta 模式：保留一行轻量提示，写明当前为邀请制内测、登录需要邀请，附申请内测入口；
 * - live 模式：自动隐藏。
 */
export function DocsBetaNotice({ lang }: { lang: string }) {
  if (siteMode === 'live') return null;

  const entry = getStartEntry(lang, 'docs');
  const t = getDocsPageTranslations(lang).betaNotice[siteMode];

  return (
    <Callout className="my-3" data-beta-notice={siteMode}>
      {t.before}
      {/* /waitlist 是服务端跳转路由，用原生链接，不走客户端路由预取 */}
      <TrackedAnchor
        href={entry.href}
        event="cta"
        source={entry.source}
        className="font-medium text-fd-foreground underline decoration-fd-primary/60 underline-offset-4 transition-colors hover:decoration-fd-primary"
      >
        {entry.label}
      </TrackedAnchor>
      {t.after}
    </Callout>
  );
}
