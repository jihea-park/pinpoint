import React from 'react';
import { FaSearch } from 'react-icons/fa';
import { useTranslation } from 'react-i18next';
import { ServerMapSearchItem, serverMapSearchFilter } from '@pinpoint-fe/ui/src/utils';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Button } from '../ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '../ui/command';
import { Checkbox } from '../ui/checkbox';
import { cn } from '../../lib';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '..';

export interface ServerMapSearchListNodeFilter {
  /** 체크되어 있으면(보이는 노드) true. */
  isChecked: (item: ServerMapSearchItem) => boolean;
  /** 체크박스를 직접 누를 수 없으면 true(USER 노드). 체크 상태는 그대로 보여 준다. */
  isDisabled: (item: ServerMapSearchItem) => boolean;
  onCheckedChange: (item: ServerMapSearchItem, checked: boolean) => void;
  /** 맨 위 All 체크박스. 모든 노드가 보일 때만 체크된다. */
  isAllChecked: boolean;
  /** All을 켜면 모든 노드를 보이게 하고, 끄면 모두 숨긴다. 검색어와 무관하게 map 전체가 대상이다. */
  onAllCheckedChange: (checked: boolean) => void;
}

export interface ServerMapSearchListProps {
  list?: ServerMapSearchItem[];
  onClickItem?: (item: ServerMapSearchItem) => void;
  inputPlaceHolder?: string;
  /**
   * 주면 항목마다 체크박스를 그려 노드를 숨기거나 보이게 한다(servicemap 노드 필터).
   * 체크가 풀린(숨긴) 항목은 눌러도 그 노드로 이동하지 않는다 — 가 봐야 보이는 것이 없다.
   */
  nodeFilter?: ServerMapSearchListNodeFilter;
}

export const ServerMapSearchList = ({
  list = [],
  onClickItem,
  inputPlaceHolder = 'Input Node Name',
  nodeFilter,
}: ServerMapSearchListProps) => {
  const { t } = useTranslation();
  const [open, setOpen] = React.useState(false);
  const allCheckboxId = React.useId();

  const handleClickItem: ServerMapSearchListProps['onClickItem'] = (item) => {
    onClickItem?.(item);
    setOpen(false);
  };

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div>
            <Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline" className="flex w-12 h-12 p-2 text-lg">
                  <FaSearch />
                </Button>
              </PopoverTrigger>
              <PopoverContent side={'left'} align="start" className="p-0 w-90">
                <Command filter={serverMapSearchFilter}>
                  <CommandInput placeholder={inputPlaceHolder} />
                  {nodeFilter && (
                    // 목록(CommandList) 밖에 두어 목록을 스크롤해도 맨 위에 남는다.
                    // 높이와 체크박스 위치를 목록의 행과 맞춘다: 바깥은 CommandGroup(p-1), 안쪽은
                    // CommandItem(px-2 py-1.5)과 같은 여백이다.
                    <div className="p-1 border-b">
                      <div className="flex items-center gap-2 px-2 py-1.5 text-sm">
                        <Checkbox
                          id={allCheckboxId}
                          checked={nodeFilter.isAllChecked}
                          onCheckedChange={(checked) =>
                            nodeFilter.onAllCheckedChange(checked === true)
                          }
                        />
                        <label htmlFor={allCheckboxId} className="flex-1 cursor-pointer">
                          All
                        </label>
                        {/* All이 하는 일. 행의 service 이름과 같은 모양이다. */}
                        <div
                          className="max-w-[60%] pl-2 text-xs truncate shrink-0 text-muted-foreground"
                          title={t('SERVER_MAP.NODE_FILTER_ALL')}
                        >
                          {t('SERVER_MAP.NODE_FILTER_ALL')}
                        </div>
                      </div>
                    </div>
                  )}
                  <CommandList>
                    <CommandEmpty>{t('COMMON.EMPTY_ON_SEARCH')}</CommandEmpty>
                    <CommandGroup>
                      {list.map((item, i) => {
                        const { node, isServiceGroup, serviceName, callee } = item;
                        // service group은 application 묶음이라 serviceType이 없다. flatten이
                        // 자식 첫 노드의 타입을 합성해 두지만 그것을 이름 뒤에 붙이면 B가
                        // TOMCAT application인 것처럼 읽힌다. 이름만 보여준다.
                        // USER 노드는 이름이 모두 `USER`라 호출하는 application으로 구별한다.
                        // 앞부분은 다른 노드와 같은 `이름 (타입)` 형식을 그대로 두고 뒤에 덧붙인다.
                        const nodeText = `${node.applicationName} (${node.serviceType})`;
                        const text = isServiceGroup
                          ? node.applicationName
                          : callee
                            ? `${nodeText} → ${callee.applicationName} (${callee.serviceType})`
                            : nodeText;
                        // cmdk는 value로 항목을 식별하므로 노드마다 하나뿐인 key를 쓴다. 보이는
                        // 글자를 value로 두면 USER처럼 같은 글자의 항목이 여럿일 때 화살표 키
                        // 강조와 Enter 선택이 엉킨다. 검색은 keywords로 한다 — 소속 service로
                        // 검색해도 소속 application이 걸리고, application 이름으로 검색하면
                        // 그 앞의 USER도 함께 걸린다.
                        const keywords = [text, serviceName].filter((k): k is string => !!k);
                        const isChecked = nodeFilter ? nodeFilter.isChecked(item) : true;

                        return (
                          <CommandItem
                            key={`${node.key}-${i}`}
                            value={node.key}
                            keywords={keywords}
                            // disabled를 쓰지 않는다 — 행 전체에 pointer-events가 꺼져 체크박스까지
                            // 누를 수 없게 된다. 숨긴 항목은 고르는 것만 막는다.
                            onSelect={() => {
                              if (isChecked) {
                                handleClickItem(item);
                              }
                            }}
                            className={cn(nodeFilter && 'gap-2', !isChecked && 'cursor-default')}
                          >
                            {nodeFilter && (
                              <Checkbox
                                checked={isChecked}
                                disabled={nodeFilter.isDisabled(item)}
                                aria-label={text}
                                // 체크박스를 누른 것이 행을 고른 것(노드로 이동)으로 번지지 않게 한다.
                                onClick={(e) => e.stopPropagation()}
                                onCheckedChange={(checked) =>
                                  nodeFilter.onCheckedChange(item, checked === true)
                                }
                              />
                            )}
                            <div
                              className={cn(
                                'flex-1 min-w-0 truncate',
                                !isChecked && 'text-muted-foreground',
                              )}
                              title={text}
                            >
                              {text}
                            </div>
                            {serviceName && (
                              // 긴 service 이름이 application 이름을 밀어내지 않도록 폭을 제한한다.
                              // shrink-0 없이 두면 이름이 긴 쪽이 행을 다 차지한다(왼쪽은 basis 0).
                              <div
                                className="max-w-[45%] pl-2 text-xs truncate shrink-0 text-muted-foreground"
                                title={serviceName}
                              >
                                {serviceName}
                              </div>
                            )}
                          </CommandItem>
                        );
                      })}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>
        </TooltipTrigger>
        <TooltipContent side="left">
          <p>Search Node</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};
