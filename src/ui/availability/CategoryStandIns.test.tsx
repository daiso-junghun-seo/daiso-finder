import { render, screen } from '@testing-library/react';
import { CategoryLoading, CategoryUnavailable } from './CategoryStandIns';

test('the loading stand-in keeps the card frame and focuses its heading', () => {
  render(<CategoryLoading locale="ko" />);
  expect(screen.getByRole('heading', { name: '어떤 종류를 찾으세요?' })).toBeInTheDocument();
  expect(screen.getAllByText('어떤 종류를 찾으세요?').length).toBeGreaterThan(1); // live region too
  expect(document.activeElement?.tagName).toBe('H1');
});

test('the failed-import stand-in says the list could not load and offers a reload', async () => {
  render(<CategoryUnavailable locale="ko" />);
  expect(document.activeElement?.tagName).toBe('H1');
  expect((await screen.findAllByText('카테고리를 불러오지 못했어요.')).length).toBeGreaterThan(0);
  expect(screen.getByRole('button', { name: '다시 확인' })).toBeInTheDocument();
});
