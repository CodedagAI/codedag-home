import localFont from 'next/font/local';

/**
 * 本地自托管 Geist 与 Geist Mono 的按 unicode-range 拆分子集，避免开发和构建依赖
 * Google Fonts 网络。只预加载 latin 子集，其余子集与主字体共用同一个 font-family，
 * 由浏览器按字符范围按需加载。
 *
 * next/font/local 要求所有入参均为静态字面量，因此各子集的 unicode-range 与
 * fallback 直接内联书写。
 */

const GeistCyrillicExt = localFont({
  src: './fonts/geist/geist-cyrillic-ext.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-family', value: "'Geist'" },
    {
      prop: 'unicode-range',
      value: 'U+0460-052F, U+1C80-1C8A, U+20B4, U+2DE0-2DFF, U+A640-A69F, U+FE2E-FE2F',
    },
  ],
});

const GeistCyrillic = localFont({
  src: './fonts/geist/geist-cyrillic.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-family', value: "'Geist'" },
    {
      prop: 'unicode-range',
      value: 'U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116',
    },
  ],
});

const GeistVietnamese = localFont({
  src: './fonts/geist/geist-vietnamese.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-family', value: "'Geist'" },
    {
      prop: 'unicode-range',
      value:
        'U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+0300-0301, U+0303-0304, U+0308-0309, U+0323, U+0329, U+1EA0-1EF9, U+20AB',
    },
  ],
});

const GeistLatinExt = localFont({
  src: './fonts/geist/geist-latin-ext.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-family', value: "'Geist'" },
    {
      prop: 'unicode-range',
      value:
        'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF',
    },
  ],
});

// 变量名决定 next/font/local 生成的 font-family 名称（'Geist'），需与上方各子集一致。
const Geist = localFont({
  src: './fonts/geist/geist-latin.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  preload: true,
  variable: '--font-sans',
  adjustFontFallback: 'Arial',
  declarations: [
    {
      prop: 'unicode-range',
      value:
        'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
    },
  ],
});

const GeistMonoCyrillicExt = localFont({
  src: './fonts/geist/geist-mono-cyrillic-ext.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-family', value: "'GeistMono'" },
    {
      prop: 'unicode-range',
      value: 'U+0460-052F, U+1C80-1C8A, U+20B4, U+2DE0-2DFF, U+A640-A69F, U+FE2E-FE2F',
    },
  ],
});

const GeistMonoCyrillic = localFont({
  src: './fonts/geist/geist-mono-cyrillic.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-family', value: "'GeistMono'" },
    {
      prop: 'unicode-range',
      value: 'U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116',
    },
  ],
});

const GeistMonoSymbols2 = localFont({
  src: './fonts/geist/geist-mono-symbols2.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-family', value: "'GeistMono'" },
    {
      prop: 'unicode-range',
      value: 'U+2000-2001, U+2004-2008, U+200A, U+23B8-23BD, U+2500-259F',
    },
  ],
});

const GeistMonoVietnamese = localFont({
  src: './fonts/geist/geist-mono-vietnamese.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-family', value: "'GeistMono'" },
    {
      prop: 'unicode-range',
      value:
        'U+0102-0103, U+0110-0111, U+0128-0129, U+0168-0169, U+01A0-01A1, U+01AF-01B0, U+0300-0301, U+0303-0304, U+0308-0309, U+0323, U+0329, U+1EA0-1EF9, U+20AB',
    },
  ],
});

const GeistMonoLatinExt = localFont({
  src: './fonts/geist/geist-mono-latin-ext.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: 'font-family', value: "'GeistMono'" },
    {
      prop: 'unicode-range',
      value:
        'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF',
    },
  ],
});

// next/font 默认的 adjustFontFallback 只会生成基于 local("Arial") 的回退字体，
// 等宽字体加载中或失败时会退化成非等宽字体；关闭它并改用系统等宽字体栈。
const GeistMono = localFont({
  src: './fonts/geist/geist-mono-latin.woff2',
  weight: '100 900',
  style: 'normal',
  display: 'swap',
  preload: true,
  variable: '--font-mono',
  adjustFontFallback: false,
  fallback: [
    'ui-monospace',
    'SFMono-Regular',
    'Menlo',
    'Monaco',
    'Consolas',
    'Liberation Mono',
    'Courier New',
    'monospace',
  ],
  declarations: [
    {
      prop: 'unicode-range',
      value:
        'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
    },
  ],
});

// 保持对非 latin 按需子集的模块引用，防止构建期摇树丢弃它们的 @font-face；
// 不向根元素输出多余的类名。
const extraSubsets = [
  GeistCyrillicExt,
  GeistCyrillic,
  GeistVietnamese,
  GeistLatinExt,
  GeistMonoCyrillicExt,
  GeistMonoCyrillic,
  GeistMonoSymbols2,
  GeistMonoVietnamese,
  GeistMonoLatinExt,
];

export const fontVariables = [
  Geist.variable,
  GeistMono.variable,
  ...extraSubsets.map((font) => (font.className ? '' : '')),
]
  .filter(Boolean)
  .join(' ');
