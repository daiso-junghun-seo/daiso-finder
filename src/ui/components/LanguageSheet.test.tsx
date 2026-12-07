// src/ui/components/LanguageSheet.test.tsx — the guidance-language sheet (owner decision
// 2026-12-07: language is its own header button, separate from appearance). One native select, so
// it takes focus on open; changing the language reports it and keeps the sheet open.
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LanguageSheet } from './LanguageSheet';

test('renders the 12-language select, labeled and focused', () => {
  render(<LanguageSheet locale="ko" onSelect={() => {}} onClose={() => {}} />);

  expect(screen.getByRole('dialog', { name: '표시 언어' })).toBeInTheDocument();
  const select = screen.getByRole('combobox', { name: '표시 언어' });
  expect(select).toHaveValue('ko');
  expect(screen.getAllByRole('option')).toHaveLength(12);
  // One control, so it is the landing — not 닫기.
  expect(select).toHaveFocus();
});

test('changing the language reports it and keeps the sheet open', async () => {
  const onSelect = vi.fn();
  const onClose = vi.fn();
  render(<LanguageSheet locale="ko" onSelect={onSelect} onClose={onClose} />);

  await userEvent.selectOptions(screen.getByRole('combobox', { name: '표시 언어' }), 'en');
  expect(onSelect).toHaveBeenCalledWith('en');
  expect(onClose).not.toHaveBeenCalled();
});

test('닫기 and Escape both dismiss', async () => {
  const onClose = vi.fn();
  const user = userEvent.setup();
  render(<LanguageSheet locale="ko" onSelect={() => {}} onClose={onClose} />);

  await user.click(screen.getByRole('button', { name: '닫기' }));
  expect(onClose).toHaveBeenCalledTimes(1);

  await user.keyboard('{Escape}');
  expect(onClose).toHaveBeenCalledTimes(2);
});

test('a composing Escape does not dismiss the sheet', () => {
  const onClose = vi.fn();
  render(<LanguageSheet locale="ko" onSelect={() => {}} onClose={onClose} />);
  fireEvent.keyDown(document, { key: 'Escape', isComposing: true });
  expect(onClose).not.toHaveBeenCalled();
});

test('the English sheet translates its own chrome', () => {
  render(<LanguageSheet locale="en" onSelect={() => {}} onClose={() => {}} />);
  expect(screen.getByRole('dialog', { name: 'Display language' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
});
