import { useCallback, useMemo, useState } from 'react';
import type { ChatMessage } from '@src/types/message';
import type {
  InitialMessages,
  MessagePatch,
  UseMessagesResult,
} from '@src/types/useMessages';

/**
 * 消息列表状态 Hook。
 *
 * 只负责持有消息数组并提供按 id 的增删改，不感知渲染与滚动：
 * - 命中之外的消息保持对象引用不变，配合 MessageItem 的 memo 只重渲染目标行；
 * - id 不存在时直接返回原数组，避免无意义的列表渲染。
 *
 * 与 Chat / MessageList 的受控设计配套使用，消息仍由调用方持有。
 */
export function useMessages<T extends ChatMessage = ChatMessage>(
  initialMessages: InitialMessages<T> = [],
): UseMessagesResult<T> {
  const [messages, setMessages] = useState<T[]>(initialMessages);

  const appendMessage = useCallback((message: T): void => {
    setMessages((previous: T[]): T[] => previous.concat(message));
  }, []);

  const updateMessage = useCallback((id: string, patch: MessagePatch<T>): void => {
    setMessages((previous: T[]): T[] => {
      let changed = false;
      const next = previous.map((message: T): T => {
        if (message.id !== id) {
          return message;
        }
        const updated =
          typeof patch === 'function'
            ? (patch as (message: T) => T)(message)
            : ({ ...message, ...patch } as T);
        if (updated === message) {
          return message;
        }
        changed = true;
        return updated;
      });
      return changed ? next : previous;
    });
  }, []);

  const removeMessage = useCallback((id: string): void => {
    setMessages((previous: T[]): T[] => {
      const next = previous.filter((message: T): boolean => message.id !== id);
      return next.length === previous.length ? previous : next;
    });
  }, []);

  return useMemo(
    (): UseMessagesResult<T> => ({
      messages,
      appendMessage,
      updateMessage,
      removeMessage,
      setMessages,
    }),
    [messages, appendMessage, updateMessage, removeMessage, setMessages],
  );
}

export default useMessages;
