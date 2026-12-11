'use client';

import { Fragment, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Check, Copy, Sparkles, Terminal, WrapText } from 'lucide-react';
import { cn } from '@/lib/cn';
import { siteConfig } from '@/lib/config';
import type { HomepageTranslations } from '@/lib/homepage-translations';
import type { SiteMode } from '@/lib/site-mode';
import { Beats, Container, TextLink, focusRing, tail } from './ui';

type InstallMethod = 'agent' | 'homebrew' | 'npm';

interface CommandMethodItem {
  id: 'homebrew' | 'npm';
  kind: 'command';
  label: string;
  hint: string;
  binary: string;
  args: string;
  command: string;
}

interface PromptMethodItem {
  id: 'agent';
  kind: 'prompt';
  label: string;
  hint: string;
  prompt: string;
}

type MethodItem = PromptMethodItem | CommandMethodItem;

const COMMAND_SPECS: readonly Omit<CommandMethodItem, 'hint'>[] = [
  {
    id: 'homebrew',
    kind: 'command',
    label: 'Homebrew',
    binary: 'brew',
    args: siteConfig.cliRelease.installCommands.homebrew.replace(/^brew\s+/, ''),
    command: siteConfig.cliRelease.installCommands.homebrew,
  },
  {
    id: 'npm',
    kind: 'command',
    label: 'npm',
    binary: 'npm',
    args: siteConfig.cliRelease.installCommands.npm.replace(/^npm\s+/, ''),
    command: siteConfig.cliRelease.installCommands.npm,
  },
];

const COPY_FEEDBACK_MS = 2000;
const DOC_URL_RE = /(https:\/\/[^\s）)]+)/g;

function renderUrlWithBreakHints(url: string) {
  const segments = url.split('/');
  return segments.map((segment, index) => (
    <Fragment key={index}>
      {index > 0 ? (
        <>
          /<wbr />
        </>
      ) : null}
      {segment}
    </Fragment>
  ));
}

function renderPromptWithUrl(prompt: string, wrapped: boolean) {
  const parts = prompt.split(DOC_URL_RE);
  return parts.map((part, index) =>
    part.startsWith('https://') ? (
      <span
        key={index}
        className={cn(
          'font-mono text-[0.92em] font-medium text-home-accent',
          wrapped && 'wrap-anywhere',
        )}
      >
        {wrapped ? renderUrlWithBreakHints(part) : part}
      </span>
    ) : (
      <span key={index}>{part}</span>
    ),
  );
}

async function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // 权限或上下文受限时回退到选区复制
    }
  }
  if (typeof document === 'undefined') return false;
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  } finally {
    document.body.removeChild(textarea);
  }
  return ok;
}

/**
 * 首屏工作流舞台下方的独立 CLI 安装章节（beta 与 live 模式显示）：
 * 与全站定价等章节保持同源的章节眉题、两拍大标题与双栏版式；桌面采用左标题与文档入口、
 * 右安装卡片与系统适用说明的 5:7 双栏（顶边齐平，切换标签页或折行时无抖动），移动端按
 * “标题 → 安装卡片与说明 → 文档入口”顺排。默认首位提供单行展示且可切换换行的 Agent
 * 安装提示词，并支持切换至与安装文档同源的 Homebrew / npm 手动命令。
 */
export function HeroInstall({
  t,
  docsPrefix,
  mode,
}: {
  t: HomepageTranslations['install'];
  docsPrefix: string;
  mode: Exclude<SiteMode, 'waitlist'>;
}) {
  const baseId = useId();
  const [method, setMethod] = useState<InstallMethod>('agent');
  const [wrapPrompt, setWrapPrompt] = useState(false);
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const methods: readonly MethodItem[] = [
    {
      id: 'agent',
      kind: 'prompt',
      label: t.agentTab,
      hint: t.agentHint,
      prompt: t.agentPrompt,
    },
    ...COMMAND_SPECS.map((spec) => ({
      ...spec,
      hint: spec.id === 'homebrew' ? t.homebrewHint : t.npmHint,
    })),
  ];

  const activeIndex = methods.findIndex((item) => item.id === method);
  const current = methods[activeIndex] ?? methods[0];
  const copyValue = current.kind === 'prompt' ? current.prompt : current.command;

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const selectMethod = (next: InstallMethod) => {
    setMethod(next);
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setCopied(false);
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    switch (event.key) {
      case 'ArrowRight':
        nextIndex = (index + 1) % methods.length;
        break;
      case 'ArrowLeft':
        nextIndex = (index - 1 + methods.length) % methods.length;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = methods.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    const target = methods[nextIndex];
    selectMethod(target.id);
    tabRefs.current[nextIndex]?.focus();
  };

  const handleCopy = async () => {
    const ok = await copyText(copyValue);
    if (!ok) return;
    setCopied(true);
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
    }
    timerRef.current = setTimeout(() => {
      setCopied(false);
      timerRef.current = null;
    }, COPY_FEEDBACK_MS);
  };

  const headingId = `${baseId}-heading`;
  const tabId = (id: InstallMethod) => `${baseId}-tab-${id}`;
  const panelId = `${baseId}-panel`;
  const copyAriaLabel = copied
    ? t.copied
    : current.kind === 'prompt'
      ? t.copyPromptLabel
      : t.copyCommandLabel.replace('{command}', current.command);
  const copiedLiveText =
    current.kind === 'prompt' ? t.copiedPromptAnnouncement : t.copiedAnnouncement;

  return (
    <section
      id="install"
      aria-labelledby={headingId}
      className="install-section scroll-mt-14"
      data-hero-install={mode}
    >
      <Container>
        <div className="grid grid-cols-1 gap-y-5 sm:gap-y-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-10 lg:gap-y-0 xl:grid-cols-[minmax(0,11fr)_minmax(0,17fr)] xl:gap-x-12">
          <div className="lg:col-start-1 lg:row-start-1">
            <p className="text-sm font-medium text-home-accent">{t.label}</p>
            <h2 id={headingId} className="home-h2 install-title mt-3">
              <Beats value={t.title} />
            </h2>
          </div>

          <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start lg:pt-7">
            <div className="hero-install-card">
              <div className="hero-install-head flex items-center justify-between gap-2 pr-2 pl-3 sm:gap-3 sm:pr-3 sm:pl-5">
                <div
                  role="tablist"
                  aria-label={t.methodsLabel}
                  className="flex min-w-0 items-center gap-2.5 sm:gap-5"
                >
                  {methods.map((item, index) => {
                    const selected = item.id === current.id;
                    return (
                      <button
                        key={item.id}
                        ref={(el) => {
                          tabRefs.current[index] = el;
                        }}
                        id={tabId(item.id)}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        aria-controls={panelId}
                        tabIndex={selected ? 0 : -1}
                        onClick={() => selectMethod(item.id)}
                        onKeyDown={(event) => handleTabKeyDown(event, index)}
                        className={cn(
                          'relative inline-flex h-11 shrink-0 items-center whitespace-nowrap text-xs font-medium transition-colors sm:text-[0.8125rem]',
                          selected ? 'text-home-ink' : 'text-home-muted hover:text-home-ink',
                          focusRing,
                        )}
                      >
                        {item.label}
                        {selected ? (
                          <span
                            className="pointer-events-none absolute right-0 bottom-0 left-0 h-0.5 rounded-full bg-home-accent"
                            aria-hidden="true"
                          />
                        ) : null}
                      </button>
                    );
                  })}
                </div>

                <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
                  {current.kind === 'prompt' ? (
                    <button
                      type="button"
                      onClick={() => setWrapPrompt((v) => !v)}
                      aria-pressed={wrapPrompt}
                      aria-label={t.wrapLines}
                      title={t.wrapLines}
                      data-wrap-toggle={wrapPrompt ? 'true' : 'false'}
                      className={cn(
                        'inline-flex size-7 shrink-0 items-center justify-center rounded-md transition-colors',
                        wrapPrompt
                          ? 'bg-home-accent/14 text-home-accent'
                          : 'text-home-muted hover:bg-home-ink/8 hover:text-home-ink dark:hover:bg-white/10',
                        focusRing,
                      )}
                    >
                      <WrapText className="size-3.5 shrink-0" aria-hidden="true" />
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    data-copied={copied ? 'true' : 'false'}
                    aria-label={copyAriaLabel}
                    title={copyAriaLabel}
                    className={cn(
                      'inline-flex size-7 shrink-0 items-center justify-center rounded-md text-xs font-medium transition-colors sm:w-auto sm:gap-1.5 sm:px-2.5',
                      copied
                        ? 'bg-home-ok/14 text-home-ok'
                        : 'bg-home-ink/5 text-home-muted hover:bg-home-ink/8 hover:text-home-ink dark:bg-white/6 dark:hover:bg-white/11',
                      focusRing,
                    )}
                  >
                    {copied ? (
                      <Check className="size-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <Copy className="size-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span className="hidden sm:inline">{copied ? t.copied : t.copy}</span>
                  </button>
                </div>
                <span role="status" aria-live="polite" className="sr-only">
                  {copied ? copiedLiveText : ''}
                </span>
              </div>

              <div className="hero-install-code px-4 py-4 sm:px-5 sm:py-[1.125rem]">
                <div
                  id={panelId}
                  role="tabpanel"
                  aria-labelledby={tabId(current.id)}
                  className="grid min-w-0 grid-cols-1"
                >
                  {/* 同格叠放各方式单行常态作为隐形最小高度基准，保证桌面与窄屏切换标签页时卡片及下方内容零抖动 */}
                  {methods.map((item) => (
                    <div
                      key={`sizer-${item.id}`}
                      aria-hidden="true"
                      className="invisible pointer-events-none col-start-1 row-start-1 min-w-0 select-none"
                    >
                      <p className="flex items-start gap-1.5 text-xs leading-normal">
                        <span className="mt-0.5 size-3.5 shrink-0" />
                        <span>{item.hint}</span>
                      </p>
                      <div className="mt-2.5 text-[0.8125rem] leading-normal sm:text-[0.875rem]">
                        &nbsp;
                      </div>
                    </div>
                  ))}

                  <div className="col-start-1 row-start-1 min-w-0">
                    {current.kind === 'prompt' ? (
                      <div
                        data-install-prompt={current.id}
                        data-wrapped={wrapPrompt ? 'true' : 'false'}
                      >
                        <p className="flex items-start gap-1.5 text-xs leading-normal text-home-muted">
                          <Sparkles
                            className="mt-0.5 size-3.5 shrink-0 text-home-accent"
                            aria-hidden="true"
                          />
                          <span>{current.hint}</span>
                        </p>
                        {wrapPrompt ? (
                          <p className="mt-2.5 text-[0.8125rem] leading-[1.6] text-home-ink sm:text-[0.875rem] sm:leading-[1.6]">
                            {renderPromptWithUrl(current.prompt, true)}
                          </p>
                        ) : (
                          <div className="hero-install-prompt-scroll mt-2.5 min-w-0">
                            <div className="hero-install-prompt-line pr-7 text-[0.8125rem] leading-normal text-home-ink sm:text-[0.875rem]">
                              {renderPromptWithUrl(current.prompt, false)}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div data-install-command-panel={current.id}>
                        <p className="flex items-start gap-1.5 text-xs leading-normal text-home-muted">
                          <Terminal
                            className="mt-0.5 size-3.5 shrink-0 text-home-accent"
                            aria-hidden="true"
                          />
                          <span>{current.hint}</span>
                        </p>
                        <div className="mt-2.5 overflow-x-auto">
                          <code className="block whitespace-nowrap font-mono text-[0.8125rem] leading-normal tracking-[-0.015em] text-home-ink sm:text-[0.875rem] sm:tracking-[-0.01em]">
                            <span className="select-none text-home-muted/70" aria-hidden="true">
                              ${' '}
                            </span>
                            <span data-install-command={current.id}>
                              <span className="font-semibold text-home-accent">
                                {current.binary}
                              </span>{' '}
                              <span>{current.args}</span>
                            </span>
                          </code>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <p className="mt-3.5 text-sm leading-[1.65] text-home-muted">{tail(t.note)}</p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 text-[0.9375rem] lg:col-start-1 lg:row-start-2 lg:mt-7 lg:self-start">
            <TextLink
              href={`${docsPrefix}/docs/get-started/installation`}
              solo
              track={{ event: 'docs', source: 'home-install' }}
            >
              {t.installationLink}
            </TextLink>
            <TextLink
              href={`${docsPrefix}/docs/get-started/quickstart`}
              solo
              track={{ event: 'docs', source: 'home-install' }}
            >
              {t.quickstartLink}
            </TextLink>
            <TextLink
              href={`${docsPrefix}/docs/get-started/let-your-agent-orchestrate`}
              solo
              track={{ event: 'docs', source: 'home-install' }}
            >
              {t.agentOrchestrateLink}
            </TextLink>
          </div>
        </div>
      </Container>
    </section>
  );
}
