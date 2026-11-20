import React, { forwardRef, memo, useCallback, useImperativeHandle } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { prefixClsName } from '@src/constants';
import { classNames } from '@src/utils/classNames';
import type { VirtualListProps, VirtualListRef } from '@src/types/virtual-list';
import './index.less';

/** 默认预渲染行数 */
const DEFAULT_OVERSCAN = 6;

/** 未测量行的默认高度估算值（像素） */
const DEFAULT_ESTIMATED_SIZE = 96;

/**
 * 通用虚拟滚动列表。
 *
 * 只负责三件事：
 * - 按可视区域计算需要渲染的行；
 * - 用绝对定位的容器承载每行，并把行间距等样式留给调用方；
 * - 通过 ref 暴露按索引滚动与滚动到末尾。
 *
 * 滚动容器由调用方提供（getScrollElement），组件自带的内容容器只负责撑出总高度，
 * 因此可以与调用方现有的自动贴底、新消息提示等滚动逻辑共存。
 */
const VirtualList = forwardRef<VirtualListRef, VirtualListProps>(function VirtualList(
  props: VirtualListProps,
  ref,
): JSX.Element {
  const {
    count,
    renderItem,
    getItemKey,
    getScrollElement,
    estimateSize = DEFAULT_ESTIMATED_SIZE,
    overscan = DEFAULT_OVERSCAN,
    contentRef,
    contentClassName,
    itemClassName,
    lastItemClassName,
  } = props;

  /** 把数字估算值包装成稳定的测量函数，避免每次渲染重建 */
  const measureEstimate = useCallback((): number => estimateSize, [estimateSize]);

  const virtualizer = useVirtualizer<HTMLElement, HTMLDivElement>({
    count,
    getScrollElement,
    estimateSize: measureEstimate,
    overscan,
    getItemKey,
  });

  useImperativeHandle(
    ref,
    (): VirtualListRef => ({
      scrollToIndex: (index, options): void => {
        virtualizer.scrollToIndex(index, options);
      },
      scrollToEnd: (options): void => {
        virtualizer.scrollToEnd(options);
      },
    }),
    [virtualizer],
  );

  return (
    <div
      ref={contentRef}
      className={classNames(`${prefixClsName}-virtual-list-content`, contentClassName)}
      style={{ height: virtualizer.getTotalSize() }}
    >
      {virtualizer.getVirtualItems().map((virtualItem): JSX.Element => {
        const isLast = virtualItem.index === count - 1;
        return (
          <div
            key={String(virtualItem.key)}
            data-index={virtualItem.index}
            ref={virtualizer.measureElement}
            className={classNames(
              `${prefixClsName}-virtual-list-item`,
              itemClassName,
              isLast && lastItemClassName,
            )}
            style={{ transform: `translateY(${virtualItem.start}px)` }}
          >
            {renderItem(virtualItem.index)}
          </div>
        );
      })}
    </div>
  );
});

VirtualList.displayName = 'VirtualList';

export default memo(VirtualList);
