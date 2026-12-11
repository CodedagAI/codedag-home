/**
 * 文档页模板里的固定文案：标题下方的内测提示，和页面底部的“反馈这一页的问题”链接。
 */

export type BetaNoticeMode = 'waitlist' | 'beta';

export interface BetaNoticeCopy {
  before: string;
  after: string;
}

export interface DocsPageTranslations {
  /**
   * 内测提示，在 waitlist 与 beta 模式下显示，live 模式隐藏。
   * 链接文字取入口模块的对应文案（lib/site-mode.ts），before 与 after 是链接前后的文字。
   */
  betaNotice: Record<BetaNoticeMode, BetaNoticeCopy>;
  reportIssue: {
    label: string;
    /** 新建 Issue 时预填的标题 */
    issueTitle: (pageTitle: string) => string;
    /** 新建 Issue 时预填的正文，pageUrl 是这一页的正式地址 */
    issueBody: (pageUrl: string) => string;
  };
}

const translations: Record<'en' | 'zh' | 'ja', DocsPageTranslations> = {
  en: {
    betaNotice: {
      waitlist: {
        before:
          'The private beta opens soon, and signing in to CodeDAG requires an invite. ',
        after: ' to get in line for one.',
      },
      beta: {
        before:
          'CodeDAG is in invite-only beta, and signing in requires an invite. ',
        after: '.',
      },
    },
    reportIssue: {
      label: 'Report an issue with this page',
      issueTitle: (pageTitle) => `Docs: ${pageTitle}`,
      issueBody: (pageUrl) => `Page: ${pageUrl}\n\nWhat's wrong or unclear:\n\n`,
    },
  },
  zh: {
    betaNotice: {
      waitlist: {
        before: '内测即将开始，登录 CodeDAG 需要邀请。可以先',
        after: '，邀请会分批通过邮件发出。',
      },
      beta: {
        before: 'CodeDAG 当前为邀请制内测，登录需要邀请。还没有邀请，可以先',
        after: '。',
      },
    },
    reportIssue: {
      label: '反馈这一页的问题',
      issueTitle: (pageTitle) => `文档：${pageTitle}`,
      issueBody: (pageUrl) => `页面：${pageUrl}\n\n问题描述：\n\n`,
    },
  },
  ja: {
    betaNotice: {
      waitlist: {
        before:
          'プライベートベータはまもなく開始します。CodeDAG へのログインには招待が必要です。',
        after: 'しておくと、招待を順次メールでお送りします。',
      },
      beta: {
        before:
          'CodeDAG は現在招待制ベータ版のため、ログインには招待が必要です。',
        after: '',
      },
    },
    reportIssue: {
      label: 'このページの問題を報告',
      issueTitle: (pageTitle) => `ドキュメント：${pageTitle}`,
      issueBody: (pageUrl) => `ページ：${pageUrl}\n\n問題の内容：\n\n`,
    },
  },
};

export function getDocsPageTranslations(lang: string): DocsPageTranslations {
  return translations[lang as keyof typeof translations] ?? translations.en;
}
