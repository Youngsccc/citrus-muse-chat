import React, { memo, useCallback, useMemo, useRef, useState } from 'react';
import { prefixClsName } from '@src/constants';
import { classNames } from '@src/utils/classNames';
import { CloseIcon } from '@src/components/Icons';
import MentionContent from '@src/components/Mention/Content';
import type { MentionRef, Segment } from '@src/types/mention';
import type { ComposerProps, ComposerQuote } from '@src/types/composer';
import { isEmptySegments } from '@src/components/Mention/dom';
import './index.less';

/**
 * 聊天输入组件：组合通用 Mention 输入区（直接引用真实组件以获取命令式 ref）
 * 与发送按钮，负责发送与清空。
 */
const ComposerContent = memo(function ComposerContent(props: ComposerProps): JSX.Element {
  const {
    onSend,
    sendButton,
    trailingSlot,
    sending = false,
    className,
    quote,
    onCancelQuote,
    onQuoteClick,
    ...mentionProps
  } = props;
  const mentionRef = useRef<MentionRef | null>(null);
  const [canSend, setCanSend] = useState<boolean>(false);
  // 引用取消后保留上一次内容，让收起动画期间引用条仍然可见
  const lastQuoteRef = useRef<ComposerQuote | null>(null);
  if (quote) {
    lastQuoteRef.current = quote;
  }
  const renderedQuote = quote ?? lastQuoteRef.current;
  const quoteVisible = quote != null;

  const handleChange = useCallback((segments: Segment[]): void => {
    setCanSend(!isEmptySegments(segments));
  }, []);

  const handleSubmit = useCallback((): void => {
    if (sending || !mentionRef.current) {
      return;
    }
    const segments = mentionRef.current.getSegments();
    if (isEmptySegments(segments)) {
      return;
    }
    onSend(segments, quote ?? undefined);
    mentionRef.current.clear();
    setCanSend(false);
  }, [onSend, sending, quote]);

  const handleCancelQuote = useCallback((): void => {
    if (onCancelQuote) {
      onCancelQuote();
    }
  }, [onCancelQuote]);

  const handleQuoteClick = useCallback((): void => {
    if (onQuoteClick && renderedQuote) {
      onQuoteClick(renderedQuote);
    }
  }, [onQuoteClick, renderedQuote]);

  const sendNode = useMemo((): React.ReactNode => {
    if (typeof sendButton === 'function') {
      return sendButton(canSend);
    }
    if (sendButton != null) {
      return sendButton;
    }
    return (
      <button
        type="button"
        className={`${prefixClsName}-composer-send-btn`}
        disabled={sending}
        onClick={handleSubmit}
      >
        发送
      </button>
    );
  }, [sendButton, canSend, sending, handleSubmit]);

  return (
    <div className={classNames(`${prefixClsName}-composer`, className)}>
      <div
        className={classNames(`${prefixClsName}-composer-quote`, {
          [`${prefixClsName}-composer-quote--visible`]: quoteVisible,
        })}
        aria-hidden={!quoteVisible}
      >
        {renderedQuote != null && (
          <div className={`${prefixClsName}-composer-quote-inner`}>
            <button
              type="button"
              className={`${prefixClsName}-composer-quote-text`}
              title={renderedQuote.content}
              disabled={!onQuoteClick}
              onClick={handleQuoteClick}
            >
              {renderedQuote.content}
            </button>
            <button
              type="button"
              className={`${prefixClsName}-composer-quote-close`}
              title="取消引用"
              aria-label="取消引用"
              disabled={!onCancelQuote}
              onClick={handleCancelQuote}
            >
              <CloseIcon />
            </button>
          </div>
        )}
      </div>

      <MentionContent
        ref={mentionRef}
        {...mentionProps}
        onChange={handleChange}
        onSubmit={handleSubmit}
        bare
      />
      <div className={`${prefixClsName}-composer-actions`}>
        {trailingSlot != null && (
          <div className={`${prefixClsName}-composer-slot`}>{trailingSlot}</div>
        )}
        {canSend && sendNode}
      </div>
    </div>
  );
});

export default ComposerContent;
