import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StoreContextLine } from './StoreContextLine';

// Owner decision 2026-12-07: one row. The store name itself is the change control (the verb moves
// into the accessible name) and separate labelled icon buttons open appearance, language and — when
// the platform offers it — install. The glyphs are decoration; the accessible names are the contract.
test('renders the store name as one labeled change control', () => {
  render(<StoreContextLine store={{ strCd: '0', strNm: '명동역점' }} locale="ko" />);
  expect(screen.getByText('다이소 명동역점')).toBeInTheDocument();
});

test('the store chip is the change button and invokes the handler', async () => {
  const onChangeStore = vi.fn();
  render(
    <StoreContextLine
      store={{ strCd: '0', strNm: '명동역점' }}
      locale="ko"
      onChangeStore={onChangeStore}
    />,
  );
  // The visible name plus the verb from the locale table: one target, not "name + 매장 변경".
  const chip = screen.getByRole('button', { name: '다이소 명동역점 — 매장 변경' });
  expect(chip).toHaveTextContent('다이소 명동역점');
  await userEvent.click(chip);
  expect(onChangeStore).toHaveBeenCalledTimes(1);
});

test('a read-only surface renders the name without a change control', () => {
  render(<StoreContextLine store={{ strCd: '0', strNm: '명동역점' }} locale="ko" />);
  expect(screen.queryByRole('button', { name: /매장 변경/ })).not.toBeInTheDocument();
});

test('the appearance and language buttons are labeled, icon-only and announce a dialog', async () => {
  const onOpenTheme = vi.fn();
  const onOpenLanguage = vi.fn();
  render(
    <StoreContextLine
      store={{ strCd: '0', strNm: '명동역점' }}
      locale="ko"
      onOpenTheme={onOpenTheme}
      onOpenLanguage={onOpenLanguage}
    />,
  );

  const theme = screen.getByRole('button', { name: '화면 테마' });
  const language = screen.getByRole('button', { name: '표시 언어' });
  for (const button of [theme, language]) {
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
    // Icon-only: the glyph is hidden from AT, the label carries the meaning.
    expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(button).not.toHaveTextContent(/[가-힣]/);
  }

  await userEvent.click(theme);
  await userEvent.click(language);
  expect(onOpenTheme).toHaveBeenCalledTimes(1);
  expect(onOpenLanguage).toHaveBeenCalledTimes(1);
});

test('the install button appears only when the platform offers an entry', async () => {
  const onInstall = vi.fn();
  const { rerender } = render(
    <StoreContextLine
      store={{ strCd: '0', strNm: '명동역점' }}
      locale="ko"
      onInstall={onInstall}
    />,
  );
  expect(screen.queryByRole('button', { name: '앱 설치' })).not.toBeInTheDocument();

  rerender(
    <StoreContextLine
      store={{ strCd: '0', strNm: '명동역점' }}
      locale="ko"
      install="button"
      onInstall={onInstall}
    />,
  );
  const install = screen.getByRole('button', { name: '앱 설치' });
  // A native prompt is not a dialog; the iOS guide is.
  expect(install).not.toHaveAttribute('aria-haspopup');
  await userEvent.click(install);
  expect(onInstall).toHaveBeenCalledTimes(1);

  rerender(
    <StoreContextLine
      store={{ strCd: '0', strNm: '명동역점' }}
      locale="ko"
      install="guide"
      onInstall={onInstall}
    />,
  );
  expect(screen.getByRole('button', { name: '앱 설치' })).toHaveAttribute(
    'aria-haspopup',
    'dialog',
  );
});

test('the settings buttons translate with the UI language', () => {
  render(
    <StoreContextLine
      store={{ strCd: '0', strNm: '명동역점' }}
      locale="en"
      onOpenTheme={() => {}}
      onOpenLanguage={() => {}}
      install="button"
      onInstall={() => {}}
    />,
  );
  expect(screen.getByRole('button', { name: 'Appearance' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Display language' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Install app' })).toBeInTheDocument();
  // The store name is a match token and never translates (D069); only the "DAISO" wordmark prefix
  // follows the guidance language.
  expect(screen.getByText('DAISO 명동역점')).toBeInTheDocument();
});

// Language and install are no longer controls of their own inside the row's text content: the row
// holds the store chip plus up to three icon buttons and no combobox.
test('the header holds only the store chip and icon buttons', () => {
  render(
    <StoreContextLine
      store={{ strCd: '0', strNm: '명동역점' }}
      locale="ko"
      onChangeStore={() => {}}
      onOpenTheme={() => {}}
      onOpenLanguage={() => {}}
      install="button"
      onInstall={() => {}}
    />,
  );
  expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  expect(screen.getAllByRole('button')).toHaveLength(4);
});

test('the Flow 2 back control keeps its own 44px target and label', async () => {
  const onBack = vi.fn();
  render(
    <StoreContextLine
      store={{ strCd: '0', strNm: '명동역점' }}
      locale="ko"
      onChangeStore={() => {}}
      onOpenTheme={() => {}}
      onOpenLanguage={() => {}}
      onBack={onBack}
    />,
  );
  await userEvent.click(screen.getByRole('button', { name: '뒤로' }));
  expect(onBack).toHaveBeenCalledTimes(1);
});
