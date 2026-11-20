import type { ComponentType, CSSProperties, ReactNode } from 'react';
import type {
  ChatMessage,
  MessageAction,
  MessagePosition,
  MessageQuote,
  MessageStatus,
} from './message';

// ==================== 对外 API ====================

/** text 模板的自定义内容渲染函数，返回的节点会被放入消息气泡容器 */
export type RenderMessageContent = (message: ChatMessage) => ReactNode;

/** 发送失败重试回调 */
export type RetryMessage = (message: ChatMessage) => void;

/** 引用消息回调 */
export type QuoteMessage = (message: ChatMessage) => void;

/** 更多菜单操作回调 */
export type TriggerMessageAction = (action: MessageAction, message: ChatMessage) => void;

/** 滚动到指定消息时的配置 */
export interface ScrollToMessageOptions {
  /** 滚动行为，默认 smooth；系统开启“减少动态效果”时自动降级为 auto */
  behavior?: ScrollBehavior;
  /**
   * 目标消息相对滚动容器的对齐方式：
   * - start：顶部对齐
   * - center：垂直居中（默认）
   * - end：底部对齐
   */
  align?: 'start' | 'center' | 'end';
}

/** 消息列表对外命令式句柄 */
export interface MessageListRef {
  /** 平滑滚动到底部，并清除新消息提示 */
  scrollToBottom: (behavior?: ScrollBehavior) => void;
  /** 滚动到指定 id 的消息，找不到目标时返回 false */
  scrollToMessage: (id: string, options?: ScrollToMessageOptions) => boolean;
  /** 控制列表末尾是否展示 Pending 消息 */
  setTyping: (typing: boolean) => void;
}

export interface MessageListProps {
  /** 消息列表，按时间正序排列 */
  messages: ChatMessage[];
  /** 自定义消息内容渲染，优先级高于内置文本模板 */
  renderContent?: RenderMessageContent;
  /** 发送失败后点击“重新发送”的回调 */
  onRetry?: RetryMessage;
  /** 点击消息工具栏“引用”的回调 */
  onQuote?: QuoteMessage;
  /** 更多菜单操作回调 */
  onAction?: TriggerMessageAction;
  /**
   * 新消息到达时，距底部超过多少屏只提示、不自动滚动。
   * 默认 1.5 屏
   */
  newMessageThresholdScreens?: number;
  /** 首次有消息时是否直接定位到底部，默认 true */
  initialScrollToBottom?: boolean;
  /**
   * 是否启用虚拟滚动，默认 true。
   * 只渲染可视区域及预渲染区域内的消息，适合长会话；
   * 关闭后一次性渲染全部消息。
   */
  virtual?: boolean;
  /** 虚拟滚动时可视区域外额外渲染的消息条数，默认 6 */
  overscan?: number;
  className?: string;
  style?: CSSProperties;
}

// ==================== 内部组件协作类型 ====================

/** 消息模板组件统一类型 */
export type MessageTemplateComponent = ComponentType<MessageTemplateProps>;

/** 消息模板组件统一入参 */
export interface MessageTemplateProps {
  message: ChatMessage;
}

/** 单条消息行组件入参 */
export interface MessageItemProps {
  message: ChatMessage;
  /** 已补齐的消息时间戳（毫秒）：调用方未传 createdAt 时由列表自动生成 */
  timestamp: number;
  /** 已结合消息 showTime 与“3 分钟内连续消息”规则计算后的时间展示状态 */
  showTime: boolean;
  renderContent?: RenderMessageContent;
  onRetry?: RetryMessage;
  onQuote?: QuoteMessage;
  onAction?: TriggerMessageAction;
  /** 点击引用条定位原文 */
  onQuoteClick?: (quote: MessageQuote) => void;
}

export interface MessageAvatarProps {
  /** 自定义头像节点；不传时按 position 使用内置默认头像 */
  avatar?: ReactNode;
  /** 消息位置，用于决定默认头像 */
  position: MessagePosition;
}

export interface MessageToolbarProps {
  /** 更多菜单项 */
  more: MessageAction[];
  /** 点击引用 */
  onQuote?: () => void;
  /** 点击更多菜单项 */
  onAction?: (action: MessageAction) => void;
}

/** 更多菜单的视口定位坐标 */
export interface MenuPosition {
  top: number;
  left: number;
}

/** 消息气泡底部附加区入参：引用、发送状态等 */
export interface MessageFooterProps {
  /** 被引用消息 */
  quote?: MessageQuote;
  /** 消息状态，仅 failed 时展示失败信息 */
  status?: MessageStatus;
  /** 重新发送回调 */
  onRetry?: () => void;
  /** 点击引用条定位原文 */
  onQuoteClick?: () => void;
}

/** 新消息提示按钮入参 */
export interface ScrollToBottomProps {
  visible: boolean;
  /** 新消息数量 */
  count: number;
  onClick: () => void;
}
