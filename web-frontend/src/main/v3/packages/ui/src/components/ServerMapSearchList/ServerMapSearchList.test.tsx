import { beforeAll, describe, expect, test, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { GetServerMap } from '@pinpoint-fe/ui/src/constants';
import { ServerMapSearchItem } from '@pinpoint-fe/ui/src/utils';
import { ServerMapSearchList, ServerMapSearchListNodeFilter } from './ServerMapSearchList';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

// cmdk와 Radix popover가 jsdom에 없는 API를 부른다.
beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

const item = (key: string, applicationName = key): ServerMapSearchItem => ({
  node: { key, applicationName, serviceType: 'TOMCAT' } as GetServerMap.NodeData,
});

const VISIBLE = item('visible');
const HIDDEN = item('hidden');
const USER = item('user');

const renderList = (
  props: { nodeFilter?: ServerMapSearchListNodeFilter; onClickItem?: () => void } = {},
) => {
  render(<ServerMapSearchList list={[VISIBLE, HIDDEN, USER]} {...props} />);
  fireEvent.click(screen.getByRole('button'));
};

const makeNodeFilter = (isAllChecked = false): ServerMapSearchListNodeFilter => ({
  isChecked: ({ node }) => node.key !== 'hidden',
  isDisabled: ({ node }) => node.key === 'user',
  onCheckedChange: vi.fn(),
  isAllChecked,
  onAllCheckedChange: vi.fn(),
});

describe('ServerMapSearchList', () => {
  test('should not render checkboxes without a node filter', () => {
    renderList();

    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
  });

  test('should render the check state of each item', () => {
    renderList({ nodeFilter: makeNodeFilter() });

    const getState = (name: string) =>
      screen.getByRole('checkbox', { name }).getAttribute('aria-checked');

    expect(getState('visible (TOMCAT)')).toBe('true');
    expect(getState('hidden (TOMCAT)')).toBe('false');
  });

  test('should disable the checkbox of a USER node', () => {
    renderList({ nodeFilter: makeNodeFilter() });

    const isDisabled = (name: string) =>
      screen.getByRole('checkbox', { name }).hasAttribute('disabled');

    expect(isDisabled('user (TOMCAT)')).toBe(true);
    expect(isDisabled('visible (TOMCAT)')).toBe(false);
  });

  test('should report the new check state without selecting the item', () => {
    const nodeFilter = makeNodeFilter();
    const onClickItem = vi.fn();
    renderList({ nodeFilter, onClickItem });

    fireEvent.click(screen.getByRole('checkbox', { name: 'visible (TOMCAT)' }));

    expect(nodeFilter.onCheckedChange).toHaveBeenCalledWith(VISIBLE, false);
    expect(onClickItem).not.toHaveBeenCalled();
  });

  test('should not select a hidden item', () => {
    const onClickItem = vi.fn();
    renderList({ nodeFilter: makeNodeFilter(), onClickItem });

    fireEvent.click(screen.getByText('hidden (TOMCAT)'));
    expect(onClickItem).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText('visible (TOMCAT)'));
    expect(onClickItem).toHaveBeenCalledWith(VISIBLE);
  });

  describe('All', () => {
    test('should render the All checkbox outside the scrolling list', () => {
      renderList({ nodeFilter: makeNodeFilter() });

      const all = screen.getByRole('checkbox', { name: 'All' });
      expect(screen.getByRole('listbox').contains(all)).toBe(false);
    });

    test('should describe what All does next to it', () => {
      renderList({ nodeFilter: makeNodeFilter() });

      expect(screen.getByText('SERVER_MAP.NODE_FILTER_ALL')).not.toBeNull();
    });

    test('should not render the All checkbox without a node filter', () => {
      renderList();

      expect(screen.queryByText('All')).toBeNull();
    });

    test.each([
      [false, true],
      [true, false],
    ])('should report %s → %s when clicked', (isAllChecked, next) => {
      const nodeFilter = makeNodeFilter(isAllChecked);
      const onClickItem = vi.fn();
      renderList({ nodeFilter, onClickItem });

      const all = screen.getByRole('checkbox', { name: 'All' });
      expect(all.getAttribute('aria-checked')).toBe(String(isAllChecked));
      fireEvent.click(all);

      expect(nodeFilter.onAllCheckedChange).toHaveBeenCalledWith(next);
      expect(onClickItem).not.toHaveBeenCalled();
    });
  });
});
