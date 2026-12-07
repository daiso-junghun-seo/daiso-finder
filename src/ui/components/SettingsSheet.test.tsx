// src/ui/components/SettingsSheet.test.tsx — the one settings surface (owner decision 2026-12-07).
// The header kept a store chip and this entry; everything that used to crowd the utility row
// (appearance, language, install) lives here under the shared modal contract.
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SettingsSheet } from './SettingsSheet';

const noop = () => {};

test('renders appearance, language and install under one labeled dialog', () => {
  render(
    <SettingsSheet
      locale="ko"
      theme="dark"
      onSelectTheme={noop}
      onSelectLocale={noop}
      install="button"
      onInstall={noop}
      onClose={noop}
    />,
  );

  expect(screen.getByRole('dialog', { name: '설정' })).toBeInTheDocument();
  // Appearance keeps the four-way choice, with the applied theme checked.
  expect(screen.getByRole('group', { name: '화면 테마' })).toBeInTheDocument();
  expect(screen.getByRole('radio', { name: '어둡게' })).toBeChecked();
  // Language is the native 12-language select, unchanged from the header it replaced.
  const select = screen.getByRole('combobox', { name: '표시 언어' });
  expect(select).toHaveValue('ko');
  expect(screen.getAllByRole('option')).toHaveLength(12);
  // Install is a row here instead of a header control.
  expect(screen.getByRole('button', { name: '앱 설치' })).toBeInTheDocument();
});

// Modal dialogs must receive focus on open. This sheet carries three groups, so 닫기 is the stable
// landing (it is also the quickest way out for a screen-reader user).
test('닫기 takes focus on open', () => {
  render(
    <SettingsSheet
      locale="ko"
      theme="system"
      onSelectTheme={noop}
      onSelectLocale={noop}
      onClose={noop}
    />,
  );
  expect(screen.getByRole('button', { name: '닫기' })).toHaveFocus();
});

test('"system" is the checked appearance when no theme is applied', () => {
  render(
    <SettingsSheet
      locale="ko"
      theme="system"
      onSelectTheme={noop}
      onSelectLocale={noop}
      onClose={noop}
    />,
  );
  expect(screen.getByRole('radio', { name: '시스템 설정 따름' })).toBeChecked();
});

test('picking a theme reports it and keeps the sheet open', async () => {
  const onSelectTheme = vi.fn();
  const onClose = vi.fn();
  render(
    <SettingsSheet
      locale="ko"
      theme="system"
      onSelectTheme={onSelectTheme}
      onSelectLocale={noop}
      onClose={onClose}
    />,
  );

  await userEvent.click(screen.getByRole('radio', { name: '네오 브루털리즘' }));
  expect(onSelectTheme).toHaveBeenCalledWith('neobrutalism');
  // Comparing styles in place is the point of the sheet, so a pick must not dismiss it.
  expect(onClose).not.toHaveBeenCalled();
  expect(screen.getByRole('dialog')).toBeInTheDocument();
});

test('changing the language reports it and keeps the sheet open', async () => {
  const onSelectLocale = vi.fn();
  const onClose = vi.fn();
  render(
    <SettingsSheet
      locale="ko"
      theme="system"
      onSelectTheme={noop}
      onSelectLocale={onSelectLocale}
      onClose={onClose}
    />,
  );

  await userEvent.selectOptions(screen.getByRole('combobox', { name: '표시 언어' }), 'en');
  expect(onSelectLocale).toHaveBeenCalledWith('en');
  expect(onClose).not.toHaveBeenCalled();
});

test('the install row is absent when the platform offers nothing', () => {
  render(
    <SettingsSheet
      locale="ko"
      theme="system"
      onSelectTheme={noop}
      onSelectLocale={noop}
      onClose={noop}
    />,
  );
  expect(screen.queryByRole('button', { name: '앱 설치' })).not.toBeInTheDocument();
});

test('the iOS install row announces that it opens the guide dialog', () => {
  render(
    <SettingsSheet
      locale="ko"
      theme="system"
      onSelectTheme={noop}
      onSelectLocale={noop}
      install="guide"
      onInstall={noop}
      onClose={noop}
    />,
  );
  expect(screen.getByRole('button', { name: '앱 설치' })).toHaveAttribute(
    'aria-haspopup',
    'dialog',
  );
});

test('a native install prompt is not announced as a dialog', () => {
  render(
    <SettingsSheet
      locale="ko"
      theme="system"
      onSelectTheme={noop}
      onSelectLocale={noop}
      install="button"
      onInstall={noop}
      onClose={noop}
    />,
  );
  expect(screen.getByRole('button', { name: '앱 설치' })).not.toHaveAttribute('aria-haspopup');
});

test('닫기 and Escape both dismiss', async () => {
  const onClose = vi.fn();
  const user = userEvent.setup();
  render(
    <SettingsSheet
      locale="ko"
      theme="light"
      onSelectTheme={noop}
      onSelectLocale={noop}
      onClose={onClose}
    />,
  );

  await user.click(screen.getByRole('button', { name: '닫기' }));
  expect(onClose).toHaveBeenCalledTimes(1);

  await user.keyboard('{Escape}');
  expect(onClose).toHaveBeenCalledTimes(2);
});

// A Korean IME cancels the composition on Escape — closing the sheet then would lose the pick
// without a close intent. Same guard as the cart and install sheets.
test('a composing Escape does not dismiss the sheet', () => {
  const onClose = vi.fn();
  render(
    <SettingsSheet
      locale="ko"
      theme="light"
      onSelectTheme={noop}
      onSelectLocale={noop}
      onClose={onClose}
    />,
  );
  fireEvent.keyDown(document, { key: 'Escape', isComposing: true });
  expect(onClose).not.toHaveBeenCalled();
});

test('the English sheet translates the labels only', () => {
  render(
    <SettingsSheet
      locale="en"
      theme="system"
      onSelectTheme={noop}
      onSelectLocale={noop}
      onClose={noop}
    />,
  );
  expect(screen.getByRole('dialog', { name: 'Settings' })).toBeInTheDocument();
  expect(screen.getByRole('group', { name: 'Appearance' })).toBeInTheDocument();
  expect(screen.getByRole('radio', { name: 'System' })).toBeChecked();
  expect(screen.getByRole('radio', { name: 'Neubrutalism' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
});
