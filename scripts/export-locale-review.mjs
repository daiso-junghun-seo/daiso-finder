// scripts/export-locale-review.mjs — generate the native-speaker review packet for the
// non-Korean copy tables (docs/review/). The tables are TypeScript modules, so this script
// bundles a tiny throwaway entry with esbuild (already a dependency), imports it, and writes
// Markdown from what the app would actually render.
//
// Why generate instead of hand-writing: the 12-locale tables and the 13 category labels drift
// every time a key is added, and a hand-copied packet silently goes stale. This one is
// reproducible: `node scripts/export-locale-review.mjs`.
//
// What it prints is exactly what the UI prints for a fixed set of sample arguments, including
// sentence templates (rendered with a real relative-time string per locale), so a reviewer can
// judge word order and particles — the part a key/value list hides.
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'docs', 'review');
const TMP_ENTRY = path.join(ROOT, '.tmp-locale-dump.ts');
const TMP_OUT = path.join(ROOT, '.tmp-locale-dump.mjs');

// The ten added languages the review item names, plus en as the reference column. ko is the
// Bible-verbatim source and is never a review target.
const DRAFT_LOCALES = ['zh-CN', 'zh-TW', 'ja', 'th', 'mn', 'ru', 'vi', 'id', 'es', 'fr'];
const ALL_LOCALES = ['ko', 'en', ...DRAFT_LOCALES];

const LOCALE_LABEL = {
  ko: '한국어 (원문, Bible)',
  en: 'English (참조 초안)',
  'zh-CN': '简体中文',
  'zh-TW': '繁體中文',
  ja: '日本語',
  th: 'ไทย',
  mn: 'Монгол',
  ru: 'Русский',
  vi: 'Tiếng Việt',
  id: 'Bahasa Indonesia',
  es: 'Español',
  fr: 'Français',
};

const ENTRY_SOURCE = `
import * as ko from './src/ui/copy';
import * as en from './src/i18n/en';
import { es } from './src/i18n/es';
import { fr } from './src/i18n/fr';
import { id } from './src/i18n/id';
import { ja } from './src/i18n/ja';
import { mn } from './src/i18n/mn';
import { ru } from './src/i18n/ru';
import { th } from './src/i18n/th';
import { vi } from './src/i18n/vi';
import { zhCN } from './src/i18n/zh-CN';
import { zhTW } from './src/i18n/zh-TW';
import { LABELS } from './src/i18n/category-labels';
import { formatRelativeTime } from './src/ui/format';

const tables = { ko, en, 'zh-CN': zhCN, 'zh-TW': zhTW, ja, th, mn, ru, vi, id, es, fr };
const now = Date.now();
const rel = (locale) => formatRelativeTime(locale, now - 180000, now);

export { tables, LABELS, rel };
`;

// One representative call per template key. Values are fixed so runs are comparable; the only
// thing that varies by locale is the sentence itself. A null fixture means "handled below".
const SAMPLE = {
  nearbyStoreRowLabel: "('강남역점', 350)",
  storeLine: "('강남역점')",
  emptyBody: "('스킨팩')",
  lowQtyCaption: '(2)',
  cachedFreshnessCaption: '(rel)',
  extraPositionsLabel: '(3)',
  restockBody: "('2026-12-10')",
  partialLocationMissingConfirmed: '(1000)',
  partialStaleCacheBody: '(rel)',
  scanEmptyBody: "('1998700000001')",
  cartLinkLabel: '(2, 5000)',
  cartTotalLabel: '(5000)',
  cartQtyText: '(2)',
  cartCheckLabel: "('스킨팩')",
  cartOtherStoresLabel: '(2)',
  cartImportDoneLabel: '(2)',
  cartImportCrossStoreLabel: '(1)',
  cartMatchCoverage: '(2, 3)',
  cartMatchStoreRow: "('강남역점', 350)",
  cartMatchMissingLabel: "('스킨팩, 휴지')",
  cartMatchUnknownLabel: "('휴지')",
  cartMatchSwitchLabel: "('강남역점')",
  cartMatchLimitNote: '(5)',
  navigationMultiHeading: '(3)',
  navigationRecoveryOther: "({ floor: '3', zone: '12' })",
  navigationStaleBody: '(rel)',
  navigationFreshnessCaption: '(now-180000, now)',
  factsFor: '({ kind })',
  altLoadingLine: '({ similar: true, nearby: true })',
  altStaleBody: '(rel)',
  altSimilarRowLabel:
    "({ productName: '마미케어 바다포도 스킨팩', price: 5000, qtyUpperBound: 2, locations: [{ floor: '3', zone: '12' }] }, { lowQtyCutoff: 3 })",
  altNearbyRowLabel: "('강남역점', 350, '21:30', false)",
  altStoreCardHeading: "('강남역점', 350)",
  altClosingLabel: "('21:30')",
  altMapLinkLabel: "('서울 강남구 강남대로 396')",
};

/**
 * Renders one template key. Returns a string, or null when the key needs no sample (constants
 * are read directly). Throws nothing: a fixture that stops matching the table shows up as a
 * visible error cell instead of silently omitting the sentence.
 */
function renderTemplate(key, table, locale, rel) {
  try {
    const row = {
      pdNo: '1',
      productName: '마미케어 바다포도 스킨팩',
      price: 5000,
      qtyUpperBound: 2,
      locations: [{ floor: '3', zone: '12' }],
    };
    switch (key) {
      case 'nearbyStoreRowLabel':
        return table.nearbyStoreRowLabel('강남역점', 350);
      case 'storeLine':
        return table.storeLine('강남역점');
      case 'emptyBody':
        return table.emptyBody('스킨팩');
      case 'lowQtyCaption':
        return table.lowQtyCaption(2);
      case 'cachedFreshnessCaption':
        return table.cachedFreshnessCaption(rel);
      case 'extraPositionsLabel':
        return table.extraPositionsLabel(3);
      case 'restockBody':
        return table.restockBody('2026-12-10');
      case 'partialLocationMissingConfirmed':
        return table.partialLocationMissingConfirmed(1000);
      case 'partialStaleCacheBody':
        return table.partialStaleCacheBody(rel);
      case 'scanEmptyBody':
        return table.scanEmptyBody('1998700000001');
      case 'cartLinkLabel':
        return table.cartLinkLabel(2, 5000);
      case 'cartTotalLabel':
        return table.cartTotalLabel(5000);
      case 'cartQtyText':
        return table.cartQtyText(2);
      case 'cartCheckLabel':
        return table.cartCheckLabel('스킨팩');
      case 'cartOtherStoresLabel':
        return table.cartOtherStoresLabel(2);
      case 'cartImportDoneLabel':
        return table.cartImportDoneLabel(2);
      case 'cartImportCrossStoreLabel':
        return table.cartImportCrossStoreLabel(1);
      case 'cartMatchCoverage':
        return table.cartMatchCoverage(2, 3);
      case 'cartMatchStoreRow':
        return table.cartMatchStoreRow('강남역점', 350);
      case 'cartMatchMissingLabel':
        return table.cartMatchMissingLabel('스킨팩, 휴지');
      case 'cartMatchUnknownLabel':
        return table.cartMatchUnknownLabel('휴지');
      case 'cartMatchSwitchLabel':
        return table.cartMatchSwitchLabel('강남역점');
      case 'cartMatchLimitNote':
        return table.cartMatchLimitNote(5);
      case 'navigationMultiHeading':
        return table.navigationMultiHeading(3);
      case 'navigationRecoveryOther':
        return table.navigationRecoveryOther({ floor: '3', zone: '12' });
      case 'navigationStaleBody':
        return table.navigationStaleBody(rel);
      case 'navigationFreshnessCaption':
        return table.navigationFreshnessCaption(Date.now() - 180000, Date.now());
      case 'factsFor':
        return ['inStock', 'temporarilyOut', 'discontinued', 'notCarried', 'restockArriving']
          .map((kind) => {
            const answer =
              kind === 'restockArriving'
                ? { kind, lchDay: '2026-12-10' }
                : kind === 'temporarilyOut'
                  ? { kind, restockOfferable: true }
                  : { kind };
            const facts = table.factsFor(answer);
            return `${kind}: ${facts.status} / ${facts.cta}`;
          })
          .join(' · ');
      case 'altLoadingLine':
        return table.altLoadingLine({ similar: true, nearby: true });
      case 'altStaleBody':
        return table.altStaleBody(rel);
      case 'altSimilarRowLabel':
        return table.altSimilarRowLabel(row, { lowQtyCutoff: 3 });
      case 'altNearbyRowLabel':
        return table.altNearbyRowLabel('강남역점', 350, '21:30', false);
      case 'altStoreCardHeading':
        return table.altStoreCardHeading('강남역점', 350);
      case 'altClosingLabel':
        return table.altClosingLabel('21:30');
      case 'altMapLinkLabel':
        return table.altMapLinkLabel('서울 강남구 강남대로 396');
      default:
        return { notATemplate: true };
    }
  } catch (error) {
    return `⚠️ ${String(error.message ?? error)}`;
  }
}

const cell = (value) => {
  if (value === undefined) return '—';
  if (value === null) return '_(null)_';
  return String(value).replace(/\|/g, '\\|').replace(/\n/g, ' ');
};

function header(title, subtitle) {
  return [
    `# ${title}`,
    '',
    subtitle,
    '',
    '> 생성: `node scripts/export-locale-review.mjs`. 손으로 고치지 않는다 — 원본은',
    '> `src/i18n/*.ts` · `src/ui/copy.ts`이고 이 문서는 그 렌더 결과다.',
    '',
  ].join('\n');
}

function rules() {
  return [
    '## 검수 규칙 (Bible D069 + 앱 규칙)',
    '',
    '1. **번역하면 안 되는 것(매치 토큰)**: 상품명, 매장명, 상표, 가격, 층·구역(`3F`·`No. 12`)의',
    '   **숫자와 기호**. 조사·어순만 번역한다. 예: `3F · No. 12`의 숫자는 그대로.',
    '2. **화면 문장은 짧고 중립적이어야 한다.** 판촉·감탄·과장 금지(Anti-goal 2). 부정적 답',
    '   (없음/품절)에서 정서적 압박을 만들지 않는다.',
    '3. **해요체/격식체 일관성**: 같은 화면 안에서 말투가 섞이면 지적한다.',
    '4. **플레이스홀더(`{count}` 등) 위치와 개수는 바꿔도 되지만, 토큰 자체는 지우지 않는다.**',
    '   위 "샘플 렌더" 열은 실제 치환 결과다 — 문장이 자연스러운지 이 열로 판단한다.',
    '5. **판정 표기**: 각 항목 옆에 `OK` / `수정: <제안>` / `질문: <내용>` 중 하나를 적는다.',
    '',
    '## 이 패킷의 범위와 한계',
    '',
    '- 상수 문자열과 **문장 템플릿의 고정 인자 렌더**를 담는다. 인자가 바뀌어도 문장 구조는 같다.',
    '- 숫자·날짜·거리·가격의 **로케일 포맷**은 `src/ui/format.ts`가 담당하며 이 표에는 결과만 보인다.',
    '- 화면 배치·줄바꿈·말줄임은 여기서 판단할 수 없다(실기기/스크린샷 필요).',
    '- 번역을 고치면 `src/i18n/<locale>.ts`의 해당 키를 바꾸고 이 스크립트를 다시 돌린다. Bible',
    '  비준 문구는 앱이 아니라 Bible에서 온다 — 이 패킷은 **초안 검수**용이다.',
    '',
  ].join('\n');
}

async function main() {
  await writeFile(TMP_ENTRY, ENTRY_SOURCE, 'utf8');
  await build({
    entryPoints: [TMP_ENTRY],
    outfile: TMP_OUT,
    bundle: true,
    platform: 'node',
    format: 'esm',
    logLevel: 'silent',
  });
  const mod = await import(`${pathToFileURL(TMP_OUT).href}?t=${Date.now()}`);
  const { tables, LABELS, rel } = mod;

  // Key set = what every table implements. en carries the reference text; es is a createCopyTable
  // table, so intersecting the two removes en-only helpers such as announcementForEn.
  const keys = Object.keys(tables.en).filter(
    (k) =>
      (typeof tables.en[k] === 'string' || typeof tables.en[k] === 'function') && k in tables.es,
  );
  const constants = keys.filter((k) => typeof tables.en[k] === 'string').sort();
  const templates = keys.filter((k) => typeof tables.en[k] === 'function').sort();

  await mkdir(path.join(OUT_DIR, 'locales'), { recursive: true });

  // --- category labels -----------------------------------------------------
  const codes = Object.keys(LABELS).sort();
  const catLines = [
    header(
      '카테고리 라벨 검수 (L1 13개 × 12로케일)',
      'Flow 1 무매치 → `카테고리로 찾기` 회복 경로가 쓰는 최상위 카테고리 라벨. 벤더는 다국어',
      '카테고리명을 주지 않아(D069 확장, B57-6) 앱이 번역한다. `nameKo`는 API 원문이며 표에 함께 둔다.',
    ),
    rules(),
    `| code | ko (원문) | ${DRAFT_LOCALES.join(' | ')} |`,
    `|---|---|${DRAFT_LOCALES.map(() => '---').join('|')}|`,
    ...codes.map((code) => {
      const row = LABELS[code];
      return `| \`${code}\` | ${cell(row.ko)} | ${DRAFT_LOCALES.map((l) => cell(row[l])).join(' | ')} |`;
    }),
    '',
    '## 서명',
    '',
    '- 언어: ______  검수자: ______  날짜: ______',
    '- 전체 판정: ☐ 승인  ☐ 수정 후 승인  ☐ 재검토 필요',
    '- 메모:',
    '',
  ];
  await writeFile(path.join(OUT_DIR, 'category-labels.md'), catLines.join('\n'), 'utf8');

  // --- per-locale packets --------------------------------------------------
  for (const locale of DRAFT_LOCALES) {
    const table = tables[locale];
    const lines = [
      header(
        `${LOCALE_LABEL[locale]} 카피 검수 — \`${locale}\``,
        `앱 UI 문구의 원어민 검수용 패킷. **ko = Bible 원문**, **en = 참조 초안**, **${locale} = 검토 대상**.`,
      ),
      rules(),
      '## 1. 상수 문자열',
      '',
      `| key | ko (원문) | en (참조) | ${locale} (검토 대상) | 판정 |`,
      '|---|---|---|---|---|',
      ...constants.map(
        (key) =>
          `| \`${key}\` | ${cell(tables.ko[key])} | ${cell(tables.en[key])} | ${cell(table[key])} |  |`,
      ),
      '',
      '## 2. 문장 템플릿 (고정 인자 샘플 렌더)',
      '',
      '> 샘플 인자는 고정이다. 실제 화면에서는 값만 달라지고 문장 구조는 같다.',
      '',
      `| key | 샘플 인자 | ko (원문) | en (참조) | ${locale} (검토 대상) | 판정 |`,
      '|---|---|---|---|---|---|',
      ...templates
        .map((key) => {
          const koOut = renderTemplate(key, tables.ko, 'ko', rel('ko'));
          const enOut = renderTemplate(key, tables.en, 'en', rel('en'));
          const loOut = renderTemplate(key, table, locale, rel(locale));
          if (koOut?.notATemplate) return null;
          return `| \`${key}\` | \`${cell(SAMPLE[key] ?? '')}\` | ${cell(koOut)} | ${cell(enOut)} | ${cell(loOut)} |  |`;
        })
        .filter(Boolean),
      '',
      '## 3. 카테고리 라벨',
      '',
      '13개 라벨은 [`../category-labels.md`](../category-labels.md)에서 함께 검수한다.',
      '',
      '## 서명',
      '',
      '- 언어: ______  검수자: ______  날짜: ______',
      '- 전체 판정: ☐ 승인  ☐ 수정 후 승인  ☐ 재검토 필요',
      '- 메모:',
      '',
    ];
    await writeFile(path.join(OUT_DIR, 'locales', `${locale}.md`), lines.join('\n'), 'utf8');
  }

  // --- index ---------------------------------------------------------------
  const index = [
    header(
      '원어민 카피 검수 패킷',
      '10개 신규 로케일 + 카테고리 라벨의 원어민 검수용 묶음. 앱이 실제로 렌더하는 값을 그대로 담는다.',
    ),
    '## 무엇을 누구에게',
    '',
    '| 파일 | 대상 언어 | 검수자 |',
    '|---|---|---|',
    ...DRAFT_LOCALES.map(
      (l) => `| [\`locales/${l}.md\`](locales/${l}.md) | ${LOCALE_LABEL[l]} | ______ |`,
    ),
    '| [`category-labels.md`](category-labels.md) | 공통(L1 13개 × 12) | 언어별 검수자 |',
    '',
    '## 절차',
    '',
    '1. 검수자에게 해당 언어 파일 1개(+카테고리 라벨 표)를 준다.',
    '2. 검수자는 각 행의 "판정" 칸에 `OK` / `수정: …` / `질문: …`을 적고 서명한다.',
    '3. 수정 제안은 `src/i18n/<locale>.ts`에 반영하고 `node scripts/export-locale-review.mjs`를',
    '   다시 돌려 패킷을 갱신한다.',
    '4. Bible 비준은 별도다 — 이 패킷은 초안 검수 자료이고, 카피 정본은 Bible이다.',
    '',
    '## 재생성',
    '',
    '```bash',
    'node scripts/export-locale-review.mjs',
    '```',
    '',
    `현재 대상: 상수 ${constants.length}키 · 문장 템플릿 ${templates.length}키 · 카테고리 라벨 ${codes.length}개 × 12로케일.`,
    '',
  ].join('\n');
  await writeFile(path.join(OUT_DIR, 'README.md'), index, 'utf8');

  console.log(
    `wrote ${path.relative(ROOT, OUT_DIR)}: ${DRAFT_LOCALES.length} locale files, ` +
      `${constants.length} constants, ${templates.length} templates, ${codes.length} labels`,
  );
}

try {
  await main();
} finally {
  await rm(TMP_ENTRY, { force: true });
  await rm(TMP_OUT, { force: true });
}
