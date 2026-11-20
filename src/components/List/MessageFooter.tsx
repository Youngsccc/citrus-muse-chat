import React, { memo } from 'react';
import { prefixClsName } from '@src/constants';
import { classNames } from '@src/utils/classNames';
import type { MessageFooterProps } from '@src/types/list';

/**
 * 消息气泡外部的附加区。
 * 统一承载引用内容与发送状态，后续可继续扩展已读、反应等能力。
 * 引用条使用浅灰背景并限制单行展示，宽度跟随消息主体。
 */
const MessageFooter = memo(function MessageFooter(props: MessageFooterProps): JSX.Element | null {
  const { quote, status, onRetry, onQuoteClick } = props;
  const failed = status === 'failed';

  if (quote == null && !failed) {
    return null;
  }

  return (
    <div className={`${prefixClsName}-message-footer`}>
      {quote != null && (
        <button
          type="button"
          className={`${prefixClsName}-message-quote`}
          title={quote.content}
          aria-label="定位到引用的消息"
          disabled={!onQuoteClick}
          onClick={onQuoteClick}
        >
          {quote.content}
        </button>
      )}

      {failed && (
        <div
          className={classNames(
            `${prefixClsName}-message-status`,
            `${prefixClsName}-message-status--failed`,
          )}
        >
          <span>发送失败</span>
          <button
            type="button"
            className={`${prefixClsName}-message-retry`}
            disabled={!onRetry}
            onClick={onRetry}
          >
            重新发送
          </button>
        </div>
      )}
    </div>
  );
});

export default MessageFooter;
