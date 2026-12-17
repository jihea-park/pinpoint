import { beforeEach, describe, expect, test, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { getDefaultStore } from 'jotai';
import { serviceMapNodeFilterAtom } from '@pinpoint-fe/ui/src/atoms';
import { ApplicationType } from '@pinpoint-fe/ui/src/constants';
import {
  EMPTY_NODE_FILTER_STATE,
  NodeFilterState,
} from '@pinpoint-fe/ui/src/utils/helper/serviceMapNodeFilter';
import { useServiceMapNodeFilter } from './useServiceMapNodeFilter';

const mockService = { current: 'aService' };
vi.mock('../utility/useRequestService', () => ({
  useRequestService: () => mockService.current,
}));

const store = getDefaultStore();
const hiddenA: NodeFilterState = { hidden: new Set(['A']) };
const APP_1: ApplicationType = { applicationName: 'app-1', serviceType: 'SPRING_BOOT' };
const APP_2: ApplicationType = { applicationName: 'app-2', serviceType: 'SPRING_BOOT' };

const renderNodeFilter = (application?: ApplicationType) =>
  renderHook(({ application }) => useServiceMapNodeFilter(application), {
    initialProps: { application },
  });

describe('useServiceMapNodeFilter', () => {
  beforeEach(() => {
    mockService.current = 'aService';
    store.set(serviceMapNodeFilterAtom, undefined);
  });

  test('should start with nothing hidden', () => {
    const { result } = renderNodeFilter();

    expect(result.current[0]).toBe(EMPTY_NODE_FILTER_STATE);
  });

  test('should keep the state for the same map across remounts', () => {
    const { result, unmount } = renderNodeFilter(APP_1);
    act(() => {
      result.current[1](hiddenA);
    });
    unmount();

    // 시간 범위를 바꾸면 map이 다시 마운트된다. 숨긴 상태는 남아야 한다.
    const { result: remounted } = renderNodeFilter(APP_1);
    expect(remounted.current[0]).toBe(hiddenA);
  });

  test('should reset when the service changes', () => {
    const { result, rerender } = renderNodeFilter();
    act(() => {
      result.current[1](hiddenA);
    });

    mockService.current = 'bService';
    rerender({ application: undefined });

    expect(result.current[0]).toBe(EMPTY_NODE_FILTER_STATE);
    expect(store.get(serviceMapNodeFilterAtom)).toBeUndefined();
  });

  test('should reset when the base application changes', () => {
    const { result, rerender } = renderNodeFilter(APP_1);
    act(() => {
      result.current[1](hiddenA);
    });

    rerender({ application: APP_2 });

    expect(result.current[0]).toBe(EMPTY_NODE_FILTER_STATE);
  });

  test('should not bring back the state when returning to the previous application', () => {
    const { result, rerender } = renderNodeFilter(APP_1);
    act(() => {
      result.current[1](hiddenA);
    });

    rerender({ application: APP_2 });
    rerender({ application: APP_1 });

    expect(result.current[0]).toBe(EMPTY_NODE_FILTER_STATE);
  });
});
