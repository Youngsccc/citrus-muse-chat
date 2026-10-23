import React, {
  forwardRef,
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { prefixClsName } from '@src/constants';
import type {
  ChatMessage,
  MessageListProps,
  MessageListRef,
  MessageQuote,
  ScrollToMessageOptions,
} from '@src/types/list';
import MessageItem from './MessageItem';
import ScrollToBottom from './ScrollToBottom';
import {
  computeTimeVisibility,
  findMessageElement,
  getDistanceToBottom,
  scrollContainerToBottom,
  scrollContainerToMessage,
} from './utils';
import './index.less';

/** 新消息距底部超过 1.5 屏时，不再自动滚动，仅展示提示 */
const DEFAULT_NEW_MESSAGE_THRESHOLD_SCREENS = 1.5;

/** 距底部小于该像素值时视为已在底部 */
const AT_BOTTOM_TOLERANCE = 8;

/** 外部 setTyping 控制生成的 Pending 消息 id */
const TYPING_MESSAGE_ID = '__orange_chat_typing__';

/**
 * 消息列表主体。
 *
 * 滚动策略：
 * 1. 首次有消息时直接定位到底部；
 * 2. 底部新增消息且用户距底部不超过阈值时，平滑滚动到新消息；
 * 3. 用户距底部超过阈值时只累计新消息数并展示快捷回底按钮；
 * 4. 用户手动回到底部后清除提示；
 * 5. 通过 ref 支持外部滚动到指定消息。
 */
const MessageListContent = forwardRef<MessageListRef, MessageListProps>(function MessageListContent(
  props: MessageListProps,
  ref,
): JSX.Element {
  const {
    messages,
    renderContent,
    onRetry,
    onQuote,
    onAction,
    newMessageThresholdScreens = DEFAULT_NEW_MESSAGE_THRESHOLD_SCREENS,
    initialScrollToBottom = true,
    className,
    style,
  } = props;

  const containerRef = useRef<HTMLDivElement | null>(null);
  /** 消息内容容器，用于监听卡片懒加载等内容高度变化 */
  const contentRef = useRef<HTMLDivElement | null>(null);
  /** 最近一次滚动后距底部的距离；内容追加不会触发 scroll，因此可用旧值判断追加前的状态 */
  const distanceToBottomRef = useRef<number>(Number.POSITIVE_INFINITY);
  /** 上一次渲染的消息数量，用于识别新增消息 */
  const previousLengthRef = useRef<number>(messages.length);
  /** 是否已完成首次定位 */
  const initializedRef = useRef<boolean>(false);
  /** 用户是否处于“跟随最新消息”状态，容器尺寸变化时据此保持贴底 */
  const stickToBottomRef = useRef<boolean>(false);
  /** 滚动事件节流帧 */
  const scrollFrameRef = useRef<number | null>(null);
  const [newMessageCount, setNewMessageCount] = useState<number>(0);
  /** 外部通过 ref.setTyping 控制的 Pending 消息 */
  const [typingMessage, setTypingMessage] = useState<ChatMessage | null>(null);
  const totalCount = messages.length + (typingMessage ? 1 : 0);

  /** 时间展示状态只依赖消息数据，滚动引起的重渲染不会重复计算 */
  const timeVisibility = useMemo((): boolean[] => computeTimeVisibility(messages), [messages]);

  const handleSetTyping = useCallback((typing: boolean): void => {
    setTypingMessage((previous: ChatMessage | null): ChatMessage | null => {
      if (!typing) {
        return null;
      }
      if (previous) {
        return previous;
      }
      return {
        id: TYPING_MESSAGE_ID,
        template: 'pending',
        position: 'left',
        user: { role: 'robot' },
        createdAt: Date.now(),
      };
    });
  }, []);

  /** 按 id 滚动到指定消息，供命令式句柄与引用定位复用 */
  const scrollToMessageById = useCallback(
    (id: string, options?: ScrollToMessageOptions): boolean => {
      const container = containerRef.current;
      if (!container) {
        return false;
      }
      const target = findMessageElement(container, id);
      if (!target) {
        return false;
      }
      scrollContainerToMessage(container, target, options);
      return true;
    },
    [],
  );

  const handleQuoteClick = useCallback(
    (quote: MessageQuote): void => {
      scrollToMessageById(quote.id);
    },
    [scrollToMessageById],
  );

  const clearNewMessageCount = useCallback((): void => {
    setNewMessageCount((previous: number): number => (previous === 0 ? previous : 0));
  }, []);

  /** 滚动到底部并清除新消息提示 */
  const handleScrollToBottom = useCallback(
    (behavior: ScrollBehavior = 'smooth'): void => {
      const container = containerRef.current;
      if (!container) {
        return;
      }
      scrollContainerToBottom(container, behavior);
      distanceToBottomRef.current = 0;
      stickToBottomRef.current = true;
      clearNewMessageCount();
    },
    [clearNewMessageCount],
  );

  const handleJumpToBottom = useCallback((): void => {
    handleScrollToBottom('smooth');
  }, [handleScrollToBottom]);

  /** 滚动事件按帧节流，只在回到底部时更新状态，避免滚动过程频繁渲染 */
  const handleScroll = useCallback((): void => {
    if (scrollFrameRef.current !== null) {
      return;
    }
    scrollFrameRef.current = window.requestAnimationFrame((): void => {
      scrollFrameRef.current = null;
      const container = containerRef.current;
      if (!container) {
        return;
      }
      const distance = getDistanceToBottom(container);
      distanceToBottomRef.current = distance;
      stickToBottomRef.current = distance <= AT_BOTTOM_TOLERANCE;
      if (distance <= AT_BOTTOM_TOLERANCE) {
        clearNewMessageCount();
      }
    });
  }, [clearNewMessageCount]);

  // 首次定位 + 新增消息的滚动决策
  useEffect((): void => {
    const container = containerRef.current;
    const previousLength = previousLengthRef.current;
    previousLengthRef.current = totalCount;

    if (!container) {
      return;
    }

    // 首次出现消息：决定是否直接定位到底部
    if (!initializedRef.current) {
      if (totalCount === 0) {
        return;
      }
      initializedRef.current = true;
      if (initialScrollToBottom) {
        scrollContainerToBottom(container, 'auto');
        distanceToBottomRef.current = 0;
        stickToBottomRef.current = true;
        clearNewMessageCount();
      } else {
        distanceToBottomRef.current = getDistanceToBottom(container);
        stickToBottomRef.current = distanceToBottomRef.current <= AT_BOTTOM_TOLERANCE;
      }
      return;
    }

    // 消息被删除、替换时不改变当前滚动位置
    if (totalCount <= previousLength) {
      return;
    }

    const threshold = newMessageThresholdScreens * container.clientHeight;
    if (distanceToBottomRef.current <= threshold) {
      handleScrollToBottom('smooth');
    } else {
      stickToBottomRef.current = false;
      setNewMessageCount((previous: number): number => previous + (totalCount - previousLength));
    }
  }, [
    totalCount,
    initialScrollToBottom,
    newMessageThresholdScreens,
    handleScrollToBottom,
    clearNewMessageCount,
  ]);

  // 容器或内容高度变化（如输入框异步渲染、卡片懒加载、窗口缩放）时，
  // 如果用户此前在底部则继续保持贴底
  useEffect((): (() => void) | undefined => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') {
      return undefined;
    }
    const observer = new ResizeObserver((entries: ResizeObserverEntry[]): void => {
      if (!stickToBottomRef.current) {
        return;
      }
      // 容器尺寸变化直接贴底；内容高度变化用平滑滚动跟随，避免懒加载卡片撑高后脱离底部
      const isContainerResize = entries.some(
        (entry: ResizeObserverEntry): boolean => entry.target === container,
      );
      scrollContainerToBottom(container, isContainerResize ? 'auto' : 'smooth');
      distanceToBottomRef.current = 0;
    });
    observer.observe(container);
    if (contentRef.current) {
      observer.observe(contentRef.current);
    }
    return (): void => {
      observer.disconnect();
    };
  }, []);

  // 卸载时取消未执行的滚动帧
  useEffect((): (() => void) => {
    return (): void => {
      if (scrollFrameRef.current !== null) {
        window.cancelAnimationFrame(scrollFrameRef.current);
        scrollFrameRef.current = null;
      }
    };
  }, []);

  useImperativeHandle(
    ref,
    (): MessageListRef => ({
      scrollToBottom: handleScrollToBottom,
      scrollToMessage: scrollToMessageById,
      setTyping: handleSetTyping,
    }),
    [handleScrollToBottom, scrollToMessageById, handleSetTyping],
  );

  const wrapperCls = `${prefixClsName}-message-list-wrapper${className ? ` ${className}` : ''}`;

  return (
    <div className={wrapperCls} style={style}>
      <div
        ref={containerRef}
        className={`${prefixClsName}-message-list`}
        role="log"
        aria-label="消息列表"
        tabIndex={0}
        onScroll={handleScroll}
      >
        <div ref={contentRef} className={`${prefixClsName}-message-list-content`}>
          {messages.map((message, index): JSX.Element => (
            <MessageItem
              key={message.id}
              message={message}
              showTime={timeVisibility[index]}
              renderContent={renderContent}
              onRetry={onRetry}
              onQuote={onQuote}
              onAction={onAction}
              onQuoteClick={handleQuoteClick}
            />
          ))}
          {typingMessage && (
            <MessageItem key={typingMessage.id} message={typingMessage} showTime={false} />
          )}
        </div>
      </div>
      <ScrollToBottom
        visible={newMessageCount > 0}
        count={newMessageCount}
        onClick={handleJumpToBottom}
      />
    </div>
  );
});

MessageListContent.displayName = 'MessageList';

export default memo(MessageListContent);
