import type { ReactNode } from 'react';
import type { MentionProps, Segment } from './mention';

/** 输入区引用内容 */
export interface ComposerQuote {
  /** 被引用消息 id */
  id: string;
  /** 单行展示的被引用原文 */
  content: string;
}

/** 发送回调：segments 为输入内容，quote 为发送时携带的引用内容 */
export type SendMessage = (segments: Segment[], quote?: ComposerQuote) => void;

export interface ComposerProps extends Omit<MentionProps, 'onChange' | 'onSubmit'> {
  /** 发送回调，携带结构化 segments 与引用内容，发送成功后内部会清空编辑区 */
  onSend: SendMessage;
  /** 发送按钮：不传则渲染默认按钮，可传函数以感知是否可发送 */
  sendButton?: ReactNode | ((canSend: boolean) => ReactNode);
  /** 尾部工具插槽（渲染在发送按钮左侧） */
  trailingSlot?: ReactNode;
  /** 发送中禁用态 */
  sending?: boolean;
  /** 当前引用内容；传入后输入框顶部展示引用条 */
  quote?: ComposerQuote | null;
  /** 取消引用回调 */
  onCancelQuote?: () => void;
  /** 点击引用条回调，可用于定位原文 */
  onQuoteClick?: (quote: ComposerQuote) => void;
}
