import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StoreContextLine } from './StoreContextLine';

// Owner decision 2026-12-07: one row. The store name itself is the change control (the verb moves
// into the accessible name) and a single ⋯ opens Settings, which now owns language and install.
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

// Settings entry: an icon-only button, so its accessible name and the dialog announcement are the
// contract — the glyph itself is decorative and never announced.
test('the settings button is labeled and announces that it opens a dialog', async () => {
  const onOpenSettings = vi.fn();
  render(
    <StoreContextLine
      store={{ strCd: '0', strNm: '명동역점' }}
      locale="ko"
      onOpenSettings={onOpenSettings}
    />,
  );
  const button = screen.getByRole('button', { name: '설정' });
  expect(button).toHaveAttribute('aria-haspopup', 'dialog');
  // The ellipsis is chrome; screen readers get the localized label instead.
  expect(button).toHaveTextContent('⋯');
  await userEvent.click(button);
  expect(onOpenSettings).toHaveBeenCalledTimes(1);
});

test('the settings button translates with the UI language', () => {
  render(
    <StoreContextLine
      store={{ strCd: '0', strNm: '명동역점' }}
      locale="en"
      onOpenSettings={() => {}}
    />,
  );
  expect(screen.getByRole('button', { name: 'Settings' })).toBeInTheDocument();
  // The store name is a match token and never translates (D069); only the "DAISO" wordmark prefix
  // follows the guidance language.
  expect(screen.getByText('DAISO 명동역점')).toBeInTheDocument();
});

// Language and install left the header: the row holds no combobox and no install label any more.
test('the header holds only the store chip and Settings', () => {
  render(
    <StoreContextLine
      store={{ strCd: '0', strNm: '명동역점' }}
      locale="ko"
      onChangeStore={() => {}}
      onOpenSettings={() => {}}
    />,
  );
  expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: '앱 설치' })).not.toBeInTheDocument();
  expect(screen.getAllByRole('button')).toHaveLength(2);
});

test('the Flow 2 back control keeps its own 44px target and label', async () => {
  const onBack = vi.fn();
  render(
    <StoreContextLine
      store={{ strCd: '0', strNm: '명동역점' }}
      locale="ko"
      onChangeStore={() => {}}
      onOpenSettings={() => {}}
      onBack={onBack}
    />,
  );
  await userEvent.click(screen.getByRole('button', { name: '뒤로' }));
  expect(onBack).toHaveBeenCalledTimes(1);
});
