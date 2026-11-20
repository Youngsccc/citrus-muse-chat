import React, { Suspense, forwardRef, memo, useCallback, useImperativeHandle, useRef } from 'react';
import { prefixClsName } from '@src/constants';
import { classNames } from '@src/utils/classNames';
import Composer from '@src/components/Composer';
import MessageList from '@src/components/List';
import type { ChatProps, ChatRef } from '@src/types/chat';
import type { ComposerQuote } from '@src/types/composer';
import type { MessageListRef, ScrollToMessageOptions } from '@src/types/list';
import './index.less';

/**
 * Chat 组件：组合消息列表与输入区。
 * 消息、发送、提及数据源及各类回调全部由外部传入，内部不包含 mock 或调试逻辑。
 * 通过 ref 可调用 scrollToMessage / scrollToBottom / setTyping。
 */
const ChatContent = forwardRef<ChatRef, ChatProps>(function ChatContent(
  props: ChatProps,
  ref,
): JSX.Element {
  const {
    messages,
    onSend,
    composer,
    onRetry,
    onQuote,
    onAction,
    renderContent,
    list,
    className,
    style,
  } = props;
  const listRef = useRef<MessageListRef | null>(null);
  const composerQuoteClick = composer.onQuoteClick;

  const handleScrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth'): void => {
    if (listRef.current) {
      listRef.current.scrollToBottom(behavior);
    }
  }, []);

  const handleScrollToMessage = useCallback(
    (id: string, options?: ScrollToMessageOptions): boolean => {
      if (!listRef.current) {
        return false;
      }
      return listRef.current.scrollToMessage(id, options);
    },
    [],
  );

  const handleSetTyping = useCallback((typing: boolean): void => {
    if (listRef.current) {
      listRef.current.setTyping(typing);
    }
  }, []);

  /** 点击输入区引用条时定位原文，同时通知外部 */
  const handleComposerQuoteClick = useCallback(
    (quote: ComposerQuote): void => {
      if (listRef.current) {
        listRef.current.scrollToMessage(quote.id);
      }
      if (composerQuoteClick) {
        composerQuoteClick(quote);
      }
    },
    [composerQuoteClick],
  );

  useImperativeHandle(
    ref,
    (): ChatRef => ({
      scrollToBottom: handleScrollToBottom,
      scrollToMessage: handleScrollToMessage,
      setTyping: handleSetTyping,
    }),
    [handleScrollToBottom, handleScrollToMessage, handleSetTyping],
  );

  return (
    <div className={classNames(prefixClsName, className)} style={style}>
      <div className={`${prefixClsName}-message-list-container`}>
        <Suspense fallback={<div className={`${prefixClsName}-message-list-loading`} />}>
          <MessageList
            ref={listRef}
            messages={messages}
            onRetry={onRetry}
            onQuote={onQuote}
            onAction={onAction}
            renderContent={renderContent}
            newMessageThresholdScreens={list?.newMessageThresholdScreens}
            initialScrollToBottom={list?.initialScrollToBottom}
            virtual={list?.virtual}
            overscan={list?.overscan}
          />
        </Suspense>
      </div>
      <div className={`${prefixClsName}-composer-container`}>
        <Suspense fallback={<div />}>
          <Composer {...composer} onSend={onSend} onQuoteClick={handleComposerQuoteClick} />
        </Suspense>
      </div>
    </div>
  );
});

ChatContent.displayName = 'Chat';

export default memo(ChatContent);
