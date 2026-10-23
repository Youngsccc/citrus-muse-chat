import React, { memo } from 'react';
import { prefixClsName } from '@src/constants';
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
      <svg
        className={`${prefixClsName}-message-jump-icon`}
        width="14"
        height="14"
        viewBox="0 0 16 16"
        aria-hidden="true"
      >
        <path
          d="M8 2.5a.75.75 0 0 1 .75.75v6.94l2.72-2.72a.75.75 0 1 1 1.06 1.06l-4 4a.75.75 0 0 1-1.06 0l-4-4a.75.75 0 1 1 1.06-1.06l2.72 2.72V3.25A.75.75 0 0 1 8 2.5Z"
          fill="currentColor"
        />
      </svg>
      <span>{label}</span>
    </button>
  );
});

export default ScrollToBottom;
