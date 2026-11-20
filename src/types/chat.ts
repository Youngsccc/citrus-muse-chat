import type { CSSProperties } from 'react';
import type { ComposerProps } from './composer';
import type { ChatMessage } from './message';
import type {
  MessageListProps,
  MessageListRef,
  QuoteMessage,
  RenderMessageContent,
  RetryMessage,
  TriggerMessageAction,
} from './list';

/**
 * Chat 输入区配置。
 * 复用 Composer 的全部能力，发送回调由 Chat 统一提供。
 */
export type ChatComposerOptions = Omit<ComposerProps, 'onSend'>;

/** Chat 消息列表行为配置 */
export type ChatListOptions = Pick<
  MessageListProps,
  'newMessageThresholdScreens' | 'initialScrollToBottom' | 'virtual' | 'overscan'
>;

/**
 * Chat 组件对外 API。
 * 组件本身不持有消息与业务数据，所有状态与副作用都由调用方控制。
 */
export interface ChatProps {
  /** 消息列表，按时间正序排列 */
  messages: ChatMessage[];
  /** 发送消息回调，携带结构化 segments 与引用内容 */
  onSend: ComposerProps['onSend'];
  /** 输入区配置，其中 fetchData 为 @ 提及数据源 */
  composer: ChatComposerOptions;
  /** 发送失败重试回调 */
  onRetry?: RetryMessage;
  /** 点击消息工具栏“引用”的回调 */
  onQuote?: QuoteMessage;
  /** 更多菜单操作回调 */
  onAction?: TriggerMessageAction;
  /** 自定义消息内容渲染 */
  renderContent?: RenderMessageContent;
  /** 消息列表行为配置 */
  list?: ChatListOptions;
  className?: string;
  style?: CSSProperties;
}

/** Chat 命令式句柄，透传消息列表的滚动定位与 typing 控制能力 */
export type ChatRef = MessageListRef;
