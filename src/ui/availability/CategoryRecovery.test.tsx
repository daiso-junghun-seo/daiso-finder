import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { AlternativeRepository, CategoryPort } from '../../domain/ports';
import type { CategoryNode, SimilarAlternative } from '../../domain/types';
import { CategoryRecovery } from './CategoryRecovery';

const STORE = { strCd: '11199', strNm: '강남역점' };

const NODES: CategoryNode[] = [
  { code: 'CTGR_01050', nameKo: '뷰티/위생', count: 5091 },
  { code: 'CTGR_00016', nameKo: '수납/정리', count: 1687 },
];

const ROWS: SimilarAlternative[] = [
  {
    pdNo: '20001',
    productName: '리빙 밀폐용기 1.4L',
    price: 3000,
    qtyUpperBound: 12,
    locations: [{ floor: '11', zone: '56' }],
  },
];

function categoryPort(list: () => Promise<CategoryNode[]>): CategoryPort {
  return { list };
}

function alternativePort(
  queryByCategory: () => Promise<SimilarAlternative[]>,
): AlternativeRepository {
  return {
    querySimilar: queryByCategory,
    queryByCategory,
    queryNearby: () => Promise.reject(new Error('withheld')),
  };
}

function renderRecovery(
  overrides: {
    port?: CategoryPort;
    alt?: AlternativeRepository;
    locale?: 'ko';
  } = {},
) {
  return render(
    <CategoryRecovery
      store={STORE}
      locale={overrides.locale ?? 'ko'}
      categoryPort={overrides.port ?? categoryPort(async () => NODES)}
      alternativePort={overrides.alt ?? alternativePort(async () => ROWS)}
    />,
  );
}

test('lists the level-1 categories as buttons and shows the store it is answering for', async () => {
  renderRecovery();
  expect(await screen.findByRole('button', { name: '뷰티/위생' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: '수납/정리' })).toBeInTheDocument();
  expect(screen.getByText(/강남역점/)).toBeInTheDocument();
  // Counts are site-wide facet counts, not this store's stock — they must never appear as a claim.
  expect(screen.queryByText('5091')).not.toBeInTheDocument();
});

test('choosing a category shows the products it has at this store, with price and location', async () => {
  const user = userEvent.setup();
  renderRecovery();
  await user.click(await screen.findByRole('button', { name: '수납/정리' }));

  expect(await screen.findByText('리빙 밀폐용기 1.4L')).toBeInTheDocument();
  expect(screen.getByText(/3,000원/)).toBeInTheDocument();
  // Back to the list is always offered, so a sparse category is not a new dead end.
  expect(screen.getByRole('button', { name: '다른 카테고리 보기' })).toBeInTheDocument();
});

test('an empty category says so plainly, and still offers the other categories', async () => {
  const user = userEvent.setup();
  renderRecovery({ alt: alternativePort(async () => []) });
  await user.click(await screen.findByRole('button', { name: '뷰티/위생' }));
  expect(
    (await screen.findAllByText('이 카테고리 상품 중 이 매장에 있는 것을 찾지 못했어요.')).length,
  ).toBeGreaterThan(0);
  expect(screen.getByRole('button', { name: '다른 카테고리 보기' })).toBeInTheDocument();
});

test('an empty tree is its own sentence, not an error banner', async () => {
  renderRecovery({ port: categoryPort(async () => []) });
  expect(await screen.findByText('지금은 보여드릴 카테고리가 없어요.')).toBeInTheDocument();
  expect(screen.queryByText(/불러오지 못했어요/)).not.toBeInTheDocument();
});

test('a failed list is a retry, and retrying reads again', async () => {
  const user = userEvent.setup();
  let attempt = 0;
  renderRecovery({
    port: categoryPort(async () => {
      attempt += 1;
      if (attempt === 1) throw new Error('502');
      return NODES;
    }),
  });
  expect((await screen.findAllByText('카테고리를 불러오지 못했어요.')).length).toBeGreaterThan(0);
  await user.click(screen.getByRole('button', { name: '다시 확인' }));
  expect(await screen.findByRole('button', { name: '뷰티/위생' })).toBeInTheDocument();
});

test('a failed category query offers a retry that re-issues the same query', async () => {
  const user = userEvent.setup();
  let calls = 0;
  renderRecovery({
    alt: alternativePort(async () => {
      calls += 1;
      if (calls === 1) throw new Error('dead');
      return ROWS;
    }),
  });
  await user.click(await screen.findByRole('button', { name: '뷰티/위생' }));
  expect(await screen.findByRole('button', { name: '다시 확인' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: '다시 확인' }));
  expect(await screen.findByText('리빙 밀폐용기 1.4L')).toBeInTheDocument();
  expect(calls).toBe(2);
});

test('the label follows the locale, while the store name stays as observed', async () => {
  renderRecovery({ locale: 'ko' });
  expect(await screen.findByRole('button', { name: '뷰티/위생' })).toBeInTheDocument();
  // The Korean store name is a match token (D069) and never translated, in any locale.
  expect(screen.getByText(/강남역점/)).toBeInTheDocument();
});
