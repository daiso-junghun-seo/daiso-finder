// test/e2e/a11y.spec.ts
import AxeBuilder from '@axe-core/playwright';
import { type Page, expect, test } from '@playwright/test';

// The six Bible states (availability-check §4). 'loading' is frozen by the dev-only scenario harness;
// the rest resolve to their canonical copy before the scan runs.
const states = [
  { name: 'default', url: '/', signature: '이 매장에 있는지' },
  { name: 'loading', url: '/?scenario=loading', signature: '이 매장 재고를 확인하고 있어요' },
  { name: 'success', url: '/?scenario=inStock', signature: '이 매장에 있어요' },
  { name: 'partial', url: '/?scenario=noLocation', signature: '위치 정보가 없어요' },
  { name: 'empty', url: '/?scenario=empty', signature: '찾지 못했어요' },
  { name: 'error', url: '/?scenario=errorNoCache', signature: '지금 연결이 원활하지 않아요' },
];

const schemes = ['light', 'dark'] as const;

// Every surface enters with the 220ms card-enter fade (layout.css). axe computes contrast from
// computed styles, so a scan that lands mid-fade measures semi-transparent text and reports
// color-contrast violations that do not exist in the settled state — the source of the intermittent
// flow 3 light-theme failures. Reduced motion is a supported mode (tokens.css cuts animation and
// transition to none), and it changes timing only, never color, so the scan still sees the real
// settled palette.
const emulateScanScheme = (page: Page, scheme: (typeof schemes)[number]) =>
  page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });

// Flow 2 guidance states (Interface/in-store-navigation.md §4) are reached through the Flow 1 CTA,
// not a URL: the hand-off is UI-shell state over the answer, so each entry names how to get there.
const navigationStates = [
  {
    name: 'navigation-single',
    url: '/?scenario=inStock',
    signature: '11층 56번',
    open: async (page: Page) => {
      await page.getByRole('button', { name: '위치 안내' }).click();
    },
  },
  {
    name: 'navigation-multi',
    url: '/?scenario=inStockMultiLocation',
    signature: '두 곳에 있어요',
    open: async (page: Page) => {
      await page.getByRole('button', { name: '위치 안내' }).click();
    },
  },
  {
    name: 'navigation-sold-out',
    url: '/?scenario=inStock&navRefresh=soldOut',
    signature: '방금 다시 확인해 보니 품절됐어요.',
    open: async (page: Page) => {
      await page.getByRole('button', { name: '위치 안내' }).click();
      // The harness keeps the entry refresh unchanged (guidance must render first); the app-resume
      // trigger is the second, designed refresh that reports 품절.
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    },
  },
  {
    name: 'navigation-recovery',
    url: '/?scenario=inStock&navRefresh=still',
    signature: '재고는 아직 있다고 나오는데, 선반에 없다면 직원에게 문의해 주세요.',
    open: async (page: Page) => {
      await page.getByRole('button', { name: '위치 안내' }).click();
      await page.getByRole('button', { name: '못 찾겠어요' }).click();
    },
  },
];

// Flow 3 states (Interface/alternative-discovery.md §5). ?alt= widens the mock-only nearby branch;
// production withholds it (§B50-2), so every Flow 1 entry goes through 대안 보기.
const openAlternatives = async (page: Page) => {
  await page.getByRole('button', { name: '대안 보기' }).click();
};

const alternativeStates = [
  {
    name: 'alternatives-list',
    url: '/?scenario=temporarilyOut',
    signature: '이 매장에 있는 비슷한 상품',
    open: openAlternatives,
  },
  {
    name: 'alternatives-nearby',
    url: '/?scenario=temporarilyOut&alt=nearby',
    signature: '이 상품이 있는 근처 매장',
    open: openAlternatives,
  },
  {
    name: 'alternatives-store-card',
    url: '/?scenario=temporarilyOut&alt=nearby',
    signature: '을지로입구점에 있어요 · 850m',
    open: async (page: Page) => {
      await openAlternatives(page);
      await page.getByRole('button', { name: /을지로입구점/ }).click();
    },
  },
  {
    name: 'alternatives-empty',
    url: '/?scenario=temporarilyOut&alt=aEmpty',
    signature: '이 매장에는 비슷한 상품이 없어요.',
    open: openAlternatives,
  },
  {
    name: 'alternatives-error',
    url: '/?scenario=temporarilyOut&alt=aFailed',
    signature: '대안을 불러오지 못했어요.',
    open: openAlternatives,
  },
];

const categoryStates = [
  {
    name: 'category-list',
    url: '/?scenario=empty&category=1',
    signature: '어떤 종류를 찾으세요?',
    open: async (page: Page) => {
      await page.getByRole('button', { name: '카테고리로 찾기' }).click();
    },
  },
  {
    name: 'category-rows',
    url: '/?scenario=empty&category=1',
    signature: '리빙 밀폐용기 1.4L',
    open: async (page: Page) => {
      await page.getByRole('button', { name: '카테고리로 찾기' }).click();
      await page.getByRole('button', { name: '수납/정리' }).click();
    },
  },
  {
    name: 'category-list-empty',
    url: '/?scenario=empty&category=1&cat=empty',
    signature: '지금은 보여드릴 카테고리가 없어요.',
    open: async (page: Page) => {
      await page.getByRole('button', { name: '카테고리로 찾기' }).click();
    },
  },
  {
    name: 'category-list-error',
    url: '/?scenario=empty&category=1&cat=failed',
    signature: '카테고리를 불러오지 못했어요.',
    open: async (page: Page) => {
      await page.getByRole('button', { name: '카테고리로 찾기' }).click();
    },
  },
];

for (const scheme of schemes) {
  for (const { name, url, signature } of states) {
    test(`state "${name}" has no serious or critical axe violations (${scheme})`, async ({
      page,
    }) => {
      await emulateScanScheme(page, scheme);
      await page.addInitScript(() => {
        localStorage.setItem(
          'daiso.storeContext',
          JSON.stringify({ strCd: '001', strNm: '명동역점' }),
        );
      });
      await page.goto(url);
      await expect(page.locator('main')).toContainText(signature);

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      const blocking = results.violations.filter(
        (violation) => violation.impact === 'serious' || violation.impact === 'critical',
      );
      expect(
        blocking.map(
          (violation) =>
            `${violation.id}: ${violation.help} (${violation.nodes.length} nodes: ${violation.nodes
              .map(
                (node) =>
                  `${node.target.join(' ')}${node.failureSummary ? ` — ${node.failureSummary.split('\n').at(-1)?.trim()}` : ''}`,
              )
              .join(', ')})`,
        ),
      ).toEqual([]);
    });
  }

  for (const { name, url, signature, open } of navigationStates) {
    test(`flow 2 "${name}" has no serious or critical axe violations (${scheme})`, async ({
      page,
    }) => {
      await emulateScanScheme(page, scheme);
      await page.addInitScript(() => {
        localStorage.setItem(
          'daiso.storeContext',
          JSON.stringify({ strCd: '001', strNm: '명동역점' }),
        );
      });
      await page.goto(url);
      await open(page);
      await expect(page.locator('main')).toContainText(signature);

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      const blocking = results.violations.filter(
        (violation) => violation.impact === 'serious' || violation.impact === 'critical',
      );
      expect(
        blocking.map(
          (violation) =>
            `${violation.id}: ${violation.help} (${violation.nodes.length} nodes: ${violation.nodes
              .map(
                (node) =>
                  `${node.target.join(' ')}${node.failureSummary ? ` — ${node.failureSummary.split('\n').at(-1)?.trim()}` : ''}`,
              )
              .join(', ')})`,
        ),
      ).toEqual([]);
    });
  }

  for (const { name, url, signature, open } of alternativeStates) {
    test(`flow 3 "${name}" has no serious or critical axe violations (${scheme})`, async ({
      page,
    }) => {
      await emulateScanScheme(page, scheme);
      await page.addInitScript(() => {
        localStorage.setItem(
          'daiso.storeContext',
          JSON.stringify({ strCd: '001', strNm: '명동역점' }),
        );
      });
      await page.goto(url);
      await open(page);
      await expect(page.locator('main')).toContainText(signature);

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      const blocking = results.violations.filter(
        (violation) => violation.impact === 'serious' || violation.impact === 'critical',
      );
      expect(
        blocking.map(
          (violation) =>
            `${violation.id}: ${violation.help} (${violation.nodes.length} nodes: ${violation.nodes
              .map(
                (node) =>
                  `${node.target.join(' ')}${node.failureSummary ? ` — ${node.failureSummary.split('\n').at(-1)?.trim()}` : ''}`,
              )
              .join(', ')})`,
        ),
      ).toEqual([]);
    });
  }

  for (const { name, url, signature, open } of categoryStates) {
    test(`category recovery "${name}" has no serious or critical axe violations (${scheme})`, async ({
      page,
    }) => {
      await emulateScanScheme(page, scheme);
      await page.addInitScript(() => {
        localStorage.setItem(
          'daiso.storeContext',
          JSON.stringify({ strCd: '001', strNm: '명동역점' }),
        );
      });
      await page.goto(url);
      await open(page);
      await expect(page.locator('main')).toContainText(signature);

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      const blocking = results.violations.filter(
        (violation) => violation.impact === 'serious' || violation.impact === 'critical',
      );
      expect(
        blocking.map(
          (violation) =>
            `${violation.id}: ${violation.help} (${violation.nodes.length} nodes: ${violation.nodes
              .map(
                (node) =>
                  `${node.target.join(' ')}${node.failureSummary ? ` ? ${violation.failureSummary.split('\n').at(-1)?.trim()}` : ''}`,
              )
              .join(', ')})`,
        ),
      ).toEqual([]);
    });
  }

  // The two header sheets (owner decision 2026-12-07: appearance and language are separate
  // buttons) each enter the same net as every other dialog, in both schemes.
  test(`theme sheet has no serious or critical axe violations (${scheme})`, async ({ page }) => {
    await emulateScanScheme(page, scheme);
    await page.addInitScript(() => {
      localStorage.setItem(
        'daiso.storeContext',
        JSON.stringify({ strCd: '001', strNm: '명동역점' }),
      );
    });
    await page.goto('/?scenario=inStock');
    await page.getByRole('button', { name: '화면 테마' }).click();
    await expect(page.getByRole('dialog', { name: '화면 테마' })).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const blocking = results.violations.filter(
      (violation) => violation.impact === 'serious' || violation.impact === 'critical',
    );
    expect(
      blocking.map(
        (violation) =>
          `${violation.id}: ${violation.help} (${violation.nodes.length} nodes: ${violation.nodes
            .map(
              (node) =>
                `${node.target.join(' ')}${node.failureSummary ? ` ? ${violation.failureSummary.split('\n').at(-1)?.trim()}` : ''}`,
            )
            .join(', ')})`,
      ),
    ).toEqual([]);
  });

  test(`language sheet has no serious or critical axe violations (${scheme})`, async ({ page }) => {
    await emulateScanScheme(page, scheme);
    await page.addInitScript(() => {
      localStorage.setItem(
        'daiso.storeContext',
        JSON.stringify({ strCd: '001', strNm: '명동역점' }),
      );
    });
    await page.goto('/?scenario=inStock');
    await page.getByRole('button', { name: '표시 언어' }).click();
    await expect(page.getByRole('dialog', { name: '표시 언어' })).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const blocking = results.violations.filter(
      (violation) => violation.impact === 'serious' || violation.impact === 'critical',
    );
    expect(
      blocking.map(
        (violation) =>
          `${violation.id}: ${violation.help} (${violation.nodes.length} nodes: ${violation.nodes
            .map(
              (node) =>
                `${node.target.join(' ')}${node.failureSummary ? ` ? ${violation.failureSummary.split('\n').at(-1)?.trim()}` : ''}`,
            )
            .join(', ')})`,
      ),
    ).toEqual([]);
  });
}
