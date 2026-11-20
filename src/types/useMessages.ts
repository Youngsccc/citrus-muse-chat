import type { Dispatch, SetStateAction } from 'react';
import type { ChatMessage } from './message';

// ==================== useMessages ====================

/**
 * 单条消息的更新方式：
 * - 对象补丁：在命中消息上做浅合并；
 * - 函数更新：接收原消息并返回新消息，适合修改嵌套字段。
 */
export type MessagePatch<T extends ChatMessage> = Partial<T> | ((message: T) => T);

/** 初始消息：直接传数组，或传惰性构造函数 */
export type InitialMessages<T extends ChatMessage> = T[] | (() => T[]);

/** useMessages 返回值 */
export interface UseMessagesResult<T extends ChatMessage = ChatMessage> {
  /** 当前消息列表，按时间正序排列 */
  messages: T[];
  /** 追加一条消息到列表末尾 */
  appendMessage: (message: T) => void;
  /**
   * 按 id 更新某条消息。
   * 只替换命中的消息对象，未命中的消息保持原引用，
   * 从而让消息列表的 memo 边界跳过其他行；id 不存在时不触发渲染。
   */
  updateMessage: (id: string, patch: MessagePatch<T>) => void;
  /** 按 id 删除消息；id 不存在时不触发渲染 */
  removeMessage: (id: string) => void;
  /** 直接替换整个列表，供重置历史、批量合并等场景使用 */
  setMessages: Dispatch<SetStateAction<T[]>>;
}
