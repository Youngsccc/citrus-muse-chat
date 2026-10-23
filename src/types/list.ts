import type { CSSProperties, ReactNode } from 'react';

// ==================== 基础消息数据 ====================

/** 消息位置：left 靠左、right 靠右、middle 居中 */
export type MessagePosition = 'left' | 'right' | 'middle';

/** 消息发送者信息 */
export interface MessageUser {
  /** 角色，约定 user 表示当前用户，robot 等表示其他发送者 */
  role?: string;
  /** 自定义头像节点，不传则不展示头像 */
  avatar?: ReactNode;
}

/**
 * 消息模板：
 * - text：普通消息气泡（默认）
 * - pending：等待中的占位消息，展示三点呼吸动画
 * - system：系统消息，居中、小字号、无气泡背景
 */
export type MessageTemplate = 'text' | 'pending' | 'system';

/**
 * 消息状态，仅 text 模板且 right 位置生效：
 * - sent：发送成功（默认值）
 * - failed：发送失败，会展示重新发送入口
 */
export type MessageStatus = 'sent' | 'failed';

/** 消息引用内容 */
export interface MessageQuote {
  /** 被引用消息 id */
  id: string;
  /** 单行展示的被引用原文 */
  content: string;
}

/** 更多菜单中的操作项 */
export interface MessageAction {
  /** 操作唯一标识，同一条消息内需保持唯一 */
  key: string;
  /** 操作文案或自定义节点 */
  label: ReactNode;
  /** 可选图标，渲染在文案左侧 */
  icon?: ReactNode;
  /** 鼠标悬浮提示 */
  title?: string;
  /** 是否处于激活态（如已点赞） */
  active?: boolean;
  disabled?: boolean;
}

/** 单条消息的工具栏配置 */
export interface MessageToolbarConfig {
  /** 是否展示工具栏，默认 true */
  show?: boolean;
  /** 更多菜单项；为空或未配置时不展示“更多”入口 */
  more?: MessageAction[];
}

/**
 * 单条消息数据结构。
 * 组件内部按不可变数据渲染，更新消息时请返回新的对象/数组。
 */
export interface ChatMessage {
  /** 消息唯一标识，同时用于滚动定位 */
  id: string;
  /** 消息模板，默认 text */
  template?: MessageTemplate;
  /** 消息位置；不传时 user.role 为 user 则靠右，否则靠左 */
  position?: MessagePosition;
  /** 消息发送者信息，含角色与可选的定制头像 */
  user?: MessageUser;
  /** 消息内容；text 用于气泡内容，system 用于系统文案，pending 忽略 */
  content?: ReactNode;
  /** 消息时间戳（毫秒），仅用于排序与时间展示计算 */
  createdAt: number;
  /** 发送状态，仅 text 模板且 right 位置生效，默认 sent */
  status?: MessageStatus;
  /** 消息工具栏配置，仅 text 模板生效 */
  toolbar?: MessageToolbarConfig;
  /** 引用消息，展示在气泡外部 */
  quote?: MessageQuote;
  /** 附加业务数据，透传给 text 模板的 renderContent 使用 */
  data?: unknown;
}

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
  /** 自定义消息内容渲染，优先级高于内置文本卡片 */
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
  className?: string;
  style?: CSSProperties;
}

// ==================== 内部组件协作类型 ====================

/** 消息卡片统一入参 */
export interface MessageCardProps {
  message: ChatMessage;
}

/** 单条消息行组件入参 */
export interface MessageItemProps {
  message: ChatMessage;
  /** 已结合“3 分钟内连续消息”规则计算后的时间展示状态 */
  showTime: boolean;
  renderContent?: RenderMessageContent;
  onRetry?: RetryMessage;
  onQuote?: QuoteMessage;
  onAction?: TriggerMessageAction;
  /** 点击引用条定位原文 */
  onQuoteClick?: (quote: MessageQuote) => void;
}

export interface MessageAvatarProps {
  /** 自定义头像节点 */
  avatar: ReactNode;
}

export interface MessageToolbarProps {
  /** 更多菜单项 */
  more: MessageAction[];
  /** 点击引用 */
  onQuote?: () => void;
  /** 点击更多菜单项 */
  onAction?: (action: MessageAction) => void;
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
