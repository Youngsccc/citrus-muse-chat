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
import { classNames } from '@src/utils/classNames';
import type { ChatMessage, MessageQuote } from '@src/types/message';
import type { MessageListProps, MessageListRef, ScrollToMessageOptions } from '@src/types/list';
import type { VirtualListRef } from '@src/types/virtual-list';
import VirtualList from '@src/components/VirtualList';
import MessageItem from './MessageItem';
import ScrollToBottom from './ScrollToBottom';
import {
  computeTimeVisibility,
  findMessageElement,
  getDistanceToBottom,
  isMessageGenerating,
  resolveMessageTimestamps,
  resolveScrollBehavior,
  scrollContainerToBottom,
  scrollContainerToMessage,
} from './utils';
import './index.less';

/** 新消息距底部超过 1.5 屏时，不再自动滚动，仅展示提示 */
const DEFAULT_NEW_MESSAGE_THRESHOLD_SCREENS = 1.5;

/** 距底部小于该像素值时视为已在底部 */
const AT_BOTTOM_TOLERANCE = 8;

/** 会改变滚动位置的按键，用于判定用户主动滚动 */
const USER_SCROLL_KEYS = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '];

/** 外部 setTyping 控制生成的 Pending 消息 id */
const TYPING_MESSAGE_ID = '__orange_chat_typing__';

/**
 * 消息列表主体。
 *
 * 滚动策略：
 * 1. 首次有消息时直接定位到底部；
 * 2. 底部新增消息且用户距底部不超过阈值时，平滑滚动到新消息；
 * 3. 最新一条消息处于生成状态（思考 / 流式）时，内容增长自动跟随贴底；
 * 4. 历史消息的文案更新不会触发滚动，避免视图被拉回底部；
 * 5. 用户主动向上滚动后停止跟随，距底部超过阈值时只累计新消息提示；
 * 6. 用户手动回到底部后恢复跟随并清除提示；
 * 7. 通过 ref 支持外部滚动到指定消息。
 *
 * 默认启用虚拟滚动，仅渲染可视区域与预渲染区域内的消息；
 * 单条消息更新时，其余消息对象引用不变，可被 MessageItem 的 memo 跳过。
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
    virtual = false,
    overscan,
    className,
    style,
  } = props;

  const containerRef = useRef<HTMLDivElement | null>(null);
  /** 虚拟滚动内核，负责窗口计算与按索引定位 */
  const virtualListRef = useRef<VirtualListRef | null>(null);
  /** 消息内容容器，用于监听模板懒加载等内容高度变化 */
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
  /** 尺寸变化后贴底的延迟帧，避免在 ResizeObserver 回调内同步修改滚动位置 */
  const pinFrameRef = useRef<number | null>(null);
  /** 用户是否主动操作过滚动（滚轮、触控、键盘、拖动滚动条），用于区分用户滚动与程序滚动 */
  const userScrollIntentRef = useRef<boolean>(false);
  /** 最新一条消息的实时引用，供尺寸监听判断是否最新消息在输出 */
  const lastMessageRef = useRef<ChatMessage | null>(null);
  /** 最新消息上一次的渲染高度与 id，用于识别高度变化是否来自最新消息 */
  const lastMessageSizeRef = useRef<{ id: string | null; height: number }>({
    id: null,
    height: 0,
  });
  const [newMessageCount, setNewMessageCount] = useState<number>(0);
  /** 外部通过 ref.setTyping 控制的 Pending 消息 */
  const [typingMessage, setTypingMessage] = useState<ChatMessage | null>(null);
  /** 未传 createdAt 的消息，其时间戳按 id 缓存在列表内部 */
  const timestampCacheRef = useRef<Map<string, number>>(new Map());

  /** 实际参与渲染的消息：列表消息 + 末尾 Pending */
  const renderMessages = useMemo((): ChatMessage[] => {
    if (!typingMessage) {
      return messages;
    }
    return messages.concat(typingMessage);
  }, [messages, typingMessage]);
  const totalCount = renderMessages.length;

  /** 供稳定的滚动回调读取最新消息序列，避免每次消息更新都重建回调 */
  const renderMessagesRef = useRef<ChatMessage[]>(renderMessages);
  renderMessagesRef.current = renderMessages;

  // 同步最新消息引用，保证 ResizeObserver 回调能读到当前生成状态
  lastMessageRef.current = messages.length > 0 ? messages[messages.length - 1] : null;

  /** 时间展示状态只依赖消息数据，滚动引起的重渲染不会重复计算 */
  const messageTimes = useMemo((): { timestamps: number[]; visibility: boolean[] } => {
    const timestamps = resolveMessageTimestamps(messages, timestampCacheRef.current);
    return { timestamps, visibility: computeTimeVisibility(messages, timestamps) };
  }, [messages]);

  /** 虚拟列表读取的滚动容器固定为消息列表容器 */
  const getScrollElement = useCallback((): HTMLDivElement | null => containerRef.current, []);

  /** 行 key 直接复用消息 id，保证增删与测量缓存正确对应 */
  const getVirtualItemKey = useCallback(
    (index: number): string => renderMessages[index]?.id ?? String(index),
    [renderMessages],
  );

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
      const index = renderMessagesRef.current.findIndex(
        (message: ChatMessage): boolean => message.id === id,
      );
      if (index === -1) {
        return false;
      }
      // 主动定位到某条消息后停止跟随，避免后续内容增长把视图拉回底部
      stickToBottomRef.current = false;
      userScrollIntentRef.current = false;

      if (virtual) {
        if (!virtualListRef.current) {
          return false;
        }
        virtualListRef.current.scrollToIndex(index, {
          align: options?.align ?? 'center',
          behavior: resolveScrollBehavior(options?.behavior ?? 'smooth'),
        });
        return true;
      }

      const target = findMessageElement(container, id);
      if (!target) {
        return false;
      }
      scrollContainerToMessage(container, target, options);
      return true;
    },
    [virtual],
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
      if (virtual) {
        if (!virtualListRef.current) {
          return;
        }
        virtualListRef.current.scrollToEnd({ behavior: resolveScrollBehavior(behavior) });
      } else {
        scrollContainerToBottom(container, behavior);
      }
      distanceToBottomRef.current = 0;
      stickToBottomRef.current = true;
      userScrollIntentRef.current = false;
      clearNewMessageCount();
    },
    [virtual, clearNewMessageCount],
  );

  const handleJumpToBottom = useCallback((): void => {
    handleScrollToBottom('smooth');
  }, [handleScrollToBottom]);

  /**
   * 下一帧贴底。
   * ResizeObserver 回调内同步改 scrollTop 会触发浏览器的
   * “ResizeObserver loop completed with undelivered notifications” 警告，
   * 因此把滚动写入延后一帧，并合并同一帧内的多次请求。
   */
  const schedulePinToBottom = useCallback((behavior: ScrollBehavior): void => {
    // 同一帧内只保留一次贴底，避免尺寸持续变化时反复取消导致永远不执行
    if (pinFrameRef.current !== null) {
      return;
    }
    pinFrameRef.current = window.requestAnimationFrame((): void => {
      pinFrameRef.current = null;
      const container = containerRef.current;
      if (!container) {
        return;
      }
      scrollContainerToBottom(container, behavior);
      distanceToBottomRef.current = 0;
    });
  }, []);

  /** 记录用户主动滚动意图：只有主动滚动才允许退出“跟随最新消息” */
  const handleUserScrollIntent = useCallback((): void => {
    userScrollIntentRef.current = true;
  }, []);

  const handleContainerMouseDown = useCallback((event: React.MouseEvent<HTMLDivElement>): void => {
    // 点击滚动条或容器空白处视为主动滚动；点击消息内容本身不算
    userScrollIntentRef.current = event.target === event.currentTarget;
  }, []);

  const handleContainerKeyDown = useCallback((event: React.KeyboardEvent<HTMLDivElement>): void => {
    if (USER_SCROLL_KEYS.indexOf(event.key) !== -1) {
      userScrollIntentRef.current = true;
    }
  }, []);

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
      if (distance <= AT_BOTTOM_TOLERANCE) {
        // 只有用户主动回到底部，或列表本来就处于跟随状态时才恢复跟随；
        // 避免“定位历史消息”从底部出发时被误判为回到底部
        if (userScrollIntentRef.current || stickToBottomRef.current) {
          stickToBottomRef.current = true;
          userScrollIntentRef.current = false;
          clearNewMessageCount();
        }
        return;
      }
      // 仅用户主动滚动才退出跟随；新增消息、内容增长等程序滚动不改变跟随状态
      if (userScrollIntentRef.current) {
        stickToBottomRef.current = false;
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
        handleScrollToBottom('auto');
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
      // 最新消息处于生成状态时直接贴底，避免平滑滚动与内容增长互相打断
      const lastMessage = lastMessageRef.current;
      const generating = lastMessage !== null && isMessageGenerating(lastMessage);
      handleScrollToBottom(generating ? 'auto' : 'smooth');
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

  // 容器或内容高度变化（如输入框异步渲染、模板懒加载、窗口缩放）时，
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
      // 容器尺寸变化直接贴底
      const isContainerResize = entries.some(
        (entry: ResizeObserverEntry): boolean => entry.target === container,
      );
      if (isContainerResize) {
        schedulePinToBottom('auto');
        return;
      }

      const lastMessage = lastMessageRef.current;
      const generating = lastMessage !== null && isMessageGenerating(lastMessage);
      // 记录最新消息自身的高度变化：懒加载撑高等场景仍需跟随
      const lastElement = lastMessage ? findMessageElement(container, lastMessage.id) : null;
      const lastHeight = lastElement ? lastElement.offsetHeight : 0;
      const lastId = lastMessage ? lastMessage.id : null;
      const previousSize = lastMessageSizeRef.current;
      lastMessageSizeRef.current = { id: lastId, height: lastHeight };
      // 虚拟滚动下最新消息滚出可视区会被卸载，此时高度为 0 不代表“变矮”；
      // 只有元素真实存在且高度变化时才视为最新消息撑高
      const lastMessageGrew =
        lastElement !== null && (previousSize.id !== lastId || previousSize.height !== lastHeight);

      // 只跟随“最新消息生成”或“最新消息自身撑高”；
      // 历史消息的文案更新只同步距离，不改变视图位置
      if (!generating && !lastMessageGrew) {
        distanceToBottomRef.current = getDistanceToBottom(container);
        return;
      }
      // 生成中的内容用即时滚动紧跟，非生成场景保留平滑过渡
      schedulePinToBottom(generating ? 'auto' : 'smooth');
    });
    observer.observe(container);
    if (contentRef.current) {
      observer.observe(contentRef.current);
    }
    return (): void => {
      observer.disconnect();
    };
  }, [schedulePinToBottom, virtual]);

  // 卸载时取消未执行的滚动帧
  useEffect((): (() => void) => {
    return (): void => {
      if (scrollFrameRef.current !== null) {
        window.cancelAnimationFrame(scrollFrameRef.current);
        scrollFrameRef.current = null;
      }
      if (pinFrameRef.current !== null) {
        window.cancelAnimationFrame(pinFrameRef.current);
        pinFrameRef.current = null;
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

  /** 渲染单条消息，虚拟与非虚拟路径共用 */
  const renderMessageItem = useCallback(
    (message: ChatMessage, index: number): JSX.Element => {
      const isTyping = index >= messages.length;
      return (
        <MessageItem
          key={message.id}
          message={message}
          timestamp={isTyping ? 0 : messageTimes.timestamps[index]}
          showTime={isTyping ? false : messageTimes.visibility[index]}
          renderContent={renderContent}
          onRetry={onRetry}
          onQuote={onQuote}
          onAction={onAction}
          onQuoteClick={handleQuoteClick}
        />
      );
    },
    [messages.length, messageTimes, renderContent, onRetry, onQuote, onAction, handleQuoteClick],
  );

  /** 虚拟列表按索引取消息，行容器与定位由 VirtualList 负责 */
  const renderVirtualItem = useCallback(
    (index: number): JSX.Element => renderMessageItem(renderMessages[index], index),
    [renderMessages, renderMessageItem],
  );

  return (
    <div className={classNames(`${prefixClsName}-message-list-wrapper`, className)} style={style}>
      <div
        ref={containerRef}
        className={`${prefixClsName}-message-list`}
        role="log"
        aria-label="消息列表"
        tabIndex={0}
        onScroll={handleScroll}
        onWheel={handleUserScrollIntent}
        onTouchStart={handleUserScrollIntent}
        onKeyDown={handleContainerKeyDown}
        onMouseDown={handleContainerMouseDown}
      >
        {virtual ? (
          <VirtualList
            ref={virtualListRef}
            count={totalCount}
            renderItem={renderVirtualItem}
            getItemKey={getVirtualItemKey}
            getScrollElement={getScrollElement}
            overscan={overscan}
            contentRef={contentRef}
            contentClassName={`${prefixClsName}-message-list-content`}
            itemClassName={`${prefixClsName}-message-virtual-item`}
            lastItemClassName={`${prefixClsName}-message-virtual-item--last`}
          />
        ) : (
          <div ref={contentRef} className={`${prefixClsName}-message-list-content`}>
            {renderMessages.map(renderMessageItem)}
          </div>
        )}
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
