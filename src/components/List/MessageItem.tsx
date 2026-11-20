import React, { Suspense, memo, useCallback, useMemo } from 'react';
import { prefixClsName } from '@src/constants';
import { classNames } from '@src/utils/classNames';
import type { MessageAction, MessageTemplate } from '@src/types/message';
import type { MessageItemProps, MessageTemplateComponent } from '@src/types/list';
import MessageAvatar from './MessageAvatar';
import MessageFooter from './MessageFooter';
import MessageToolbar from './MessageToolbar';
import { getMessageTemplate } from '@src/components/templates';
import { formatMessageTime } from './utils';

/** 模板懒加载占位：文本模板展示骨架条，其余模板保持空白避免布局跳动 */
const renderTemplateFallback = (template: MessageTemplate): JSX.Element | null => {
  if (template !== 'text') {
    return null;
  }
  return <span className={`${prefixClsName}-message-template-skeleton`} aria-hidden="true" />;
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
 * 头像位置由 position 修饰类控制；头像默认按 position 统一生成，
 * 调用方可通过消息级 avatar 覆盖或关闭，不在 JS 中做左右分支，方便外部样式覆盖。
 */
const MessageItem = memo(function MessageItem(props: MessageItemProps): JSX.Element {
  const { message, timestamp, showTime, renderContent, onRetry, onQuote, onAction, onQuoteClick } =
    props;
  const { id, template = 'text', position: messagePosition, avatar, toolbar, status } = message;

  const position = messagePosition ?? 'left';
  const isOutgoing = position === 'right';
  const isPending = template === 'pending';
  const isFailed = template === 'text' && isOutgoing && status === 'failed';
  /** 仅有自定义头像时按传入内容展示，否则 left / right 使用默认头像，middle 不展示 */
  const showAvatar = !isPending && (avatar !== undefined ? avatar !== null : position !== 'middle');
  /** text 与 streaming 共用气泡内的操作能力，pending / system 不提供 */
  const isTextLike = template === 'text' || template === 'streaming';
  const showToolbar = isTextLike && toolbar?.show !== false;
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

  /** 按模板解析懒加载组件，组件引用在模板不变时保持稳定 */
  const TemplateComponent = useMemo(
    (): MessageTemplateComponent => getMessageTemplate(template),
    [template],
  );

  /** 不同模板对应不同组件；只有 text 模板开放自定义内容渲染 */
  const contentNode = useMemo((): React.ReactNode => {
    if (template === 'text' && renderContent) {
      return renderContent(message);
    }
    return <TemplateComponent message={message} />;
  }, [template, message, renderContent, TemplateComponent]);

  /** meta 区域独立于消息主体，时间居中展示 */
  const metaNode = showTime ? (
    <div className={`${prefixClsName}-message-meta`}>
      <time className={`${prefixClsName}-message-time`}>{formatMessageTime(timestamp)}</time>
    </div>
  ) : null;

  // 系统消息不参与左右布局，直接居中展示
  if (template === 'system') {
    return (
      <div
        className={classNames(
          `${prefixClsName}-message-item`,
          `${prefixClsName}-message-item--system`,
        )}
        data-message-id={id}
      >
        {metaNode}
        <Suspense fallback={renderTemplateFallback(template)}>{contentNode}</Suspense>
      </div>
    );
  }

  return (
    <div className={`${prefixClsName}-message-item`} data-message-id={id}>
      {metaNode}
      <div
        className={classNames(
          `${prefixClsName}-message-main`,
          `${prefixClsName}-message-main--${position}`,
          `${prefixClsName}-message-main--${template}`,
        )}
      >
        <div className={`${prefixClsName}-message-avatar-slot`}>
          {showAvatar && <MessageAvatar avatar={avatar} position={position} />}
        </div>
        <div className={`${prefixClsName}-message-body`}>
          <div
            className={classNames(
              `${prefixClsName}-message-content`,
              `${prefixClsName}-message-content--${position}`,
            )}
          >
            <div
              className={classNames(
                `${prefixClsName}-message-bubble`,
                `${prefixClsName}-message-bubble--${position}`,
                {
                  [`${prefixClsName}-message-bubble--pending`]: isPending,
                  [`${prefixClsName}-message-bubble--failed`]: isFailed,
                  [`${prefixClsName}-message-bubble--thinking`]: template === 'thinking',
                },
              )}
            >
              <Suspense fallback={renderTemplateFallback(template)}>{contentNode}</Suspense>
            </div>

            {showToolbar && (
              <MessageToolbar
                more={moreActions}
                onQuote={onQuote ? handleQuote : undefined}
                onAction={handleAction}
              />
            )}
          </div>

          {isTextLike && (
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
