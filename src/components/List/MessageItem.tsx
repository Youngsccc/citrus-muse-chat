import React, { Suspense, memo, useCallback, useMemo } from 'react';
import { prefixClsName } from '@src/constants';
import type { MessageAction, MessageItemProps, MessageTemplate } from '@src/types/list';
import MessageAvatar from './MessageAvatar';
import MessageFooter from './MessageFooter';
import MessageToolbar from './MessageToolbar';
import { getMessageCard } from './cards';
import type { MessageCardComponent } from './cards';
import { formatMessageTime } from './utils';

/** 卡片懒加载占位：文本卡片展示骨架条，其余模板保持空白避免布局跳动 */
const renderCardFallback = (template: MessageTemplate): JSX.Element | null => {
  if (template !== 'text') {
    return null;
  }
  return <span className={`${prefixClsName}-message-card-skeleton`} aria-hidden="true" />;
};

/** 稳定的空菜单引用，避免无更多菜单时重复创建数组 */
const EMPTY_MORE_ACTIONS: MessageAction[] = [];

/**
 * 单条消息。
 *
 * 结构分为两个区域：
 * - meta：居中的时间等元信息；
 * - main：头像 + 消息主体（气泡、失败状态、操作工具栏）。
 *
 * 头像位置由 position 修饰类控制，头像内容来自 user.avatar，
 * 不在 JS 中做左右分支，方便外部样式覆盖。
 */
const MessageItem = memo(function MessageItem(props: MessageItemProps): JSX.Element {
  const { message, showTime, renderContent, onRetry, onQuote, onAction, onQuoteClick } = props;
  const {
    id,
    template = 'text',
    position: messagePosition,
    user,
    toolbar,
    createdAt,
    status,
  } = message;

  const position = messagePosition ?? (user?.role === 'user' ? 'right' : 'left');
  const isOutgoing = position === 'right';
  const isPending = template === 'pending';
  const isFailed = template === 'text' && isOutgoing && status === 'failed';
  const showToolbar = template === 'text' && toolbar?.show !== false;
  const moreActions = toolbar?.more ?? EMPTY_MORE_ACTIONS;

  const handleRetry = useCallback((): void => {
    if (onRetry) {
      onRetry(message);
    }
  }, [message, onRetry]);

  const handleAction = useCallback(
    (action: MessageAction): void => {
      if (onAction) {
        onAction(action, message);
      }
    },
    [message, onAction],
  );

  const handleQuote = useCallback((): void => {
    if (onQuote) {
      onQuote(message);
    }
  }, [message, onQuote]);

  const handleQuoteClick = useCallback((): void => {
    if (onQuoteClick && message.quote) {
      onQuoteClick(message.quote);
    }
  }, [message.quote, onQuoteClick]);

  /** 按模板解析懒加载卡片组件，组件引用在模板不变时保持稳定 */
  const CardComponent = useMemo((): MessageCardComponent => getMessageCard(template), [template]);

  /** 不同模板对应不同卡片；只有 text 模板开放自定义内容渲染 */
  const contentNode = useMemo((): React.ReactNode => {
    if (template === 'text' && renderContent) {
      return renderContent(message);
    }
    return <CardComponent message={message} />;
  }, [template, message, renderContent, CardComponent]);

  /** meta 区域独立于消息主体，时间居中展示 */
  const metaNode = showTime ? (
    <div className={`${prefixClsName}-message-meta`}>
      <time className={`${prefixClsName}-message-time`}>{formatMessageTime(createdAt)}</time>
    </div>
  ) : null;

  // 系统消息不参与左右布局，直接居中展示
  if (template === 'system') {
    return (
      <div
        className={`${prefixClsName}-message-item ${prefixClsName}-message-item--system`}
        data-message-id={id}
      >
        {metaNode}
        <Suspense fallback={renderCardFallback(template)}>{contentNode}</Suspense>
      </div>
    );
  }

  const mainCls = `${prefixClsName}-message-main ${prefixClsName}-message-main--${position} ${prefixClsName}-message-main--${template}`;
  const bubbleCls = `${prefixClsName}-message-bubble ${prefixClsName}-message-bubble--${position}${
    isPending ? ` ${prefixClsName}-message-bubble--pending` : ''
  }${isFailed ? ` ${prefixClsName}-message-bubble--failed` : ''}`;

  return (
    <div className={`${prefixClsName}-message-item`} data-message-id={id}>
      {metaNode}
      <div className={mainCls}>
        <div className={`${prefixClsName}-message-avatar-slot`}>
          {user?.avatar != null && <MessageAvatar avatar={user.avatar} />}
        </div>
        <div className={`${prefixClsName}-message-body`}>
          <div
            className={`${prefixClsName}-message-content ${prefixClsName}-message-content--${position}`}
          >
            <div className={bubbleCls}>
              <Suspense fallback={renderCardFallback(template)}>{contentNode}</Suspense>
            </div>

            {showToolbar && (
              <MessageToolbar
                more={moreActions}
                onQuote={onQuote ? handleQuote : undefined}
                onAction={handleAction}
              />
            )}
          </div>

          {template === 'text' && (
            <MessageFooter
              quote={message.quote}
              status={status}
              onRetry={onRetry ? handleRetry : undefined}
              onQuoteClick={onQuoteClick ? handleQuoteClick : undefined}
            />
          )}
        </div>
      </div>
    </div>
  );
});

export default MessageItem;
