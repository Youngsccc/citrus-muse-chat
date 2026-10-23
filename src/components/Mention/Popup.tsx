import React, { forwardRef, memo, useCallback } from 'react';
import type { CSSProperties, ForwardedRef, MouseEvent, ReactNode } from 'react';
import { prefixClsName } from '@src/constants';
import type { MentionItem, PopupPosition } from '@src/types/mention';

interface PopupItemProps {
  item: MentionItem;
  active: boolean;
  renderItem?: (item: MentionItem) => ReactNode;
  onSelect: (item: MentionItem) => void;
}

const PopupItem = memo(function PopupItem(props: PopupItemProps): JSX.Element {
  const { item, active, renderItem, onSelect } = props;
  const handleClick = useCallback((): void => {
    onSelect(item);
  }, [item, onSelect]);
  const cls = `${prefixClsName}-mention-popup-item${active ? ' is-active' : ''}`;
  return (
    <div className={cls} onClick={handleClick}>
      {renderItem ? renderItem(item) : item.label}
    </div>
  );
});

interface PopupProps {
  visible: boolean;
  items: MentionItem[];
  loading: boolean;
  error: Error | null;
  emptyText: string;
  activeIndex: number;
  position: PopupPosition | null;
  renderItem?: (item: MentionItem) => ReactNode;
  onSelect: (item: MentionItem) => void;
  onMouseDown: (e: MouseEvent) => void;
}

const Popup = memo(
  forwardRef<HTMLDivElement, PopupProps>(function Popup(
    props: PopupProps,
    ref: ForwardedRef<HTMLDivElement>,
  ): JSX.Element | null {
    const {
      visible,
      items,
      loading,
      error,
      emptyText,
      activeIndex,
      position,
      renderItem,
      onSelect,
      onMouseDown,
    } = props;
    if (!visible) {
      return null;
    }

    let content: ReactNode;
    if (loading) {
      content = <div className={`${prefixClsName}-mention-popup-state`}>加载中…</div>;
    } else if (error) {
      content = <div className={`${prefixClsName}-mention-popup-state`}>加载失败</div>;
    } else if (items.length === 0) {
      content = <div className={`${prefixClsName}-mention-popup-state`}>{emptyText}</div>;
    } else {
      content = items.map((item: MentionItem, index: number): JSX.Element => {
        return (
          <PopupItem
            key={item.id}
            item={item}
            active={index === activeIndex}
            renderItem={renderItem}
            onSelect={onSelect}
          />
        );
      });
    }

    // 定位测量完成前先隐藏（visibility 保留布局，供 offsetHeight 测量）
    const style: CSSProperties = position
      ? { left: position.left, top: position.top, maxHeight: position.maxHeight }
      : { visibility: 'hidden' };
    const cls = `${prefixClsName}-mention-popup${position ? ` is-${position.placement}` : ''}`;

    return (
      <div ref={ref} className={cls} style={style} onMouseDown={onMouseDown}>
        {content}
      </div>
    );
  }),
);

export default Popup;
