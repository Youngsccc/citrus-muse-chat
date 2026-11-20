import React, { memo } from 'react';
import { prefixClsName } from '@src/constants';
import { ArrowDownIcon } from '@src/components/Icons';
import type { ScrollToBottomProps } from '@src/types/list';

const MAX_DISPLAY_COUNT = 99;

/**
 * 新消息提示 / 快速回到底部按钮。
 * 仅当用户远离底部且收到新消息时出现，点击后平滑滚动到底部。
 */
const ScrollToBottom = memo(function ScrollToBottom(
  props: ScrollToBottomProps,
): JSX.Element | null {
  const { visible, count, onClick } = props;

  if (!visible) {
    return null;
  }

  const displayCount = count > MAX_DISPLAY_COUNT ? `${MAX_DISPLAY_COUNT}+` : String(count);
  const label = count > 0 ? `${displayCount} 条新消息` : '回到底部';

  return (
    <button
      type="button"
      className={`${prefixClsName}-message-jump`}
      aria-label={count > 0 ? `${label}，回到底部` : '回到底部'}
      onClick={onClick}
    >
      <ArrowDownIcon className={`${prefixClsName}-message-jump-icon`} />
      <span>{label}</span>
    </button>
  );
});

export default ScrollToBottom;
