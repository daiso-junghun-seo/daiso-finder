// src/ui/components/ThemeSheet.test.tsx — the appearance picker (owner decisions 2026-12-06
// §B57-26/D091, 2026-12-07 separate entry). Four native radios, one group: the current choice is
// checked and focused, a pick reports the choice without closing, and the sheet follows the shared
// modal contract (Escape, IME-safe).
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeSheet } from './ThemeSheet';

test('renders the four choices with the current one checked and focused', () => {
  render(<ThemeSheet locale="ko" current="dark" onSelect={() => {}} onClose={() => {}} />);

  expect(screen.getByRole('dialog', { name: '화면 테마' })).toBeInTheDocument();
  expect(screen.getByRole('radio', { name: '시스템 설정 따름' })).not.toBeChecked();
  expect(screen.getByRole('radio', { name: '밝게' })).not.toBeChecked();
  expect(screen.getByRole('radio', { name: '어둡게' })).toBeChecked();
  expect(screen.getByRole('radio', { name: '어둡게' })).toHaveFocus();
  expect(screen.getByRole('radio', { name: '네오 브루털리즘' })).not.toBeChecked();
});

test('"system" is the checked choice when no theme is applied', () => {
  render(<ThemeSheet locale="ko" current="system" onSelect={() => {}} onClose={() => {}} />);
  expect(screen.getByRole('radio', { name: '시스템 설정 따름' })).toBeChecked();
});

test('a pick reports the choice and keeps the sheet open', async () => {
  const onSelect = vi.fn();
  const onClose = vi.fn();
  render(<ThemeSheet locale="ko" current="system" onSelect={onSelect} onClose={onClose} />);

  await userEvent.click(screen.getByRole('radio', { name: '네오 브루털리즘' }));
  expect(onSelect).toHaveBeenCalledWith('neobrutalism');
  // Comparing styles in place is the point of the sheet, so a pick must not dismiss it.
  expect(onClose).not.toHaveBeenCalled();
  expect(screen.getByRole('dialog')).toBeInTheDocument();
});

test('닫기 and Escape both dismiss', async () => {
  const onClose = vi.fn();
  const user = userEvent.setup();
  render(<ThemeSheet locale="ko" current="light" onSelect={() => {}} onClose={onClose} />);

  await user.click(screen.getByRole('button', { name: '닫기' }));
  expect(onClose).toHaveBeenCalledTimes(1);

  await user.keyboard('{Escape}');
  expect(onClose).toHaveBeenCalledTimes(2);
});

// A Korean IME cancels the composition on Escape — closing the sheet then would lose the pick
// without a close intent. Same guard as the cart and install sheets.
test('a composing Escape does not dismiss the sheet', () => {
  const onClose = vi.fn();
  render(<ThemeSheet locale="ko" current="light" onSelect={() => {}} onClose={onClose} />);
  fireEvent.keyDown(document, { key: 'Escape', isComposing: true });
  expect(onClose).not.toHaveBeenCalled();
});

test('the English sheet translates the labels only', () => {
  render(<ThemeSheet locale="en" current="system" onSelect={() => {}} onClose={() => {}} />);
  expect(screen.getByRole('dialog', { name: 'Appearance' })).toBeInTheDocument();
  expect(screen.getByRole('radio', { name: 'System' })).toBeChecked();
  expect(screen.getByRole('radio', { name: 'Neubrutalism' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
});

// Owner redesign 2026-12-10 (P11): each option carries a decorative preview swatch, so the sheet
// answers "what does this style look like?" without adding a word of copy in any locale.
test('every option carries a decorative preview swatch', () => {
  const { container } = render(
    <ThemeSheet locale="ko" current="system" onSelect={() => {}} onClose={() => {}} />,
  );
  const swatches = container.querySelectorAll('.appearance-swatch');
  expect(swatches).toHaveLength(4);
  for (const value of ['system', 'light', 'dark', 'neobrutalism']) {
    expect(container.querySelector(`.appearance-swatch--${value}`)).not.toBeNull();
  }
  // Decorative: the accessible name stays the radio's label alone.
  for (const swatch of swatches) expect(swatch).toHaveAttribute('aria-hidden', 'true');
  expect(screen.getByRole('radio', { name: '시스템 설정 따름' })).toBeChecked();
});
