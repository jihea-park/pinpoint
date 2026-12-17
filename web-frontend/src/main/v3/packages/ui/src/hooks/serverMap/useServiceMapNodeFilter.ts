import React from 'react';
import { useAtom, useAtomValue } from 'jotai';
import { serviceMapNodeFilterAtom } from '@pinpoint-fe/ui/src/atoms';
import { ApplicationType } from '@pinpoint-fe/ui/src/constants';
import { useRequestService } from '../utility/useRequestService';
import {
  EMPTY_NODE_FILTER_STATE,
  NodeFilterState,
} from '@pinpoint-fe/ui/src/utils/helper/serviceMapNodeFilter';

const useNodeFilterScope = (application?: ApplicationType | null) => {
  const serviceName = useRequestService();
  return application?.applicationName
    ? `${serviceName}^${application.applicationName}^${application.serviceType}`
    : `${serviceName}`;
};

/**
 * 지금 보고 있는 map의 노드 필터 상태(읽기 전용). 바꾸지 않고 숨김 여부만 보는 곳이 쓴다
 * (`ServerMapPage`가 기준 노드를 다시 고를 때). `application`은 `useServiceMapNodeFilter`와 같게 넘긴다.
 */
export const useServiceMapNodeFilterState = (application?: ApplicationType | null) => {
  const scope = useNodeFilterScope(application);
  const stored = useAtomValue(serviceMapNodeFilterAtom);
  return stored && stored.scope === scope ? stored.state : EMPTY_NODE_FILTER_STATE;
};

/**
 * 지금 보고 있는 map의 노드 필터 상태와 그것을 바꾸는 함수.
 *
 * 상태는 그것을 정한 map(scope)과 함께 저장한다. scope는 service이고, DEFAULT service처럼 기준
 * application을 골라 그리는 map이면 그 application까지다 — application을 바꾸면 다른 map이다.
 * 호출하는 쪽은 기준 application이 있는 map에서만 `application`을 넘긴다.
 *
 * - 읽을 때: 저장된 scope가 지금과 다르면 빈 상태로 읽는다. 아래 effect는 한 박자 늦어, 그 사이 이전
 *   map에서 숨긴 key가 새 map에 적용될 수 있다.
 * - scope가 바뀌면 저장된 상태를 지운다. 읽을 때만 걸러 두면 A → B → A로 돌아왔을 때 A에서 숨긴
 *   상태가 되살아난다.
 *
 * 시간 범위를 바꿔 map이 다시 마운트되어도 scope가 같으므로 상태는 유지된다.
 */
export const useServiceMapNodeFilter = (application?: ApplicationType | null) => {
  const scope = useNodeFilterScope(application);
  const [stored, setStored] = useAtom(serviceMapNodeFilterAtom);
  const state = stored && stored.scope === scope ? stored.state : EMPTY_NODE_FILTER_STATE;

  React.useEffect(() => {
    if (stored && stored.scope !== scope) {
      setStored(undefined);
    }
  }, [scope, stored, setStored]);

  const setState = React.useCallback(
    (next: NodeFilterState) => setStored({ scope, state: next }),
    [scope, setStored],
  );

  return [state, setState] as const;
};
