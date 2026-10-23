import type { ForwardRefExoticComponent, RefAttributes } from 'react';
import { lazy } from 'react';
import type { MessageListProps, MessageListRef } from '@src/types/list';

/**
 * 消息列表懒加载入口。
 * 调用方需提供 Suspense 边界；通过 ref 可使用 scrollToBottom / scrollToMessage。
 */
const MessageList = lazy(
  () =>
    import(
      /* webpackChunkName: "MessageList" */
      './Content'
    ),
) as unknown as ForwardRefExoticComponent<MessageListProps & RefAttributes<MessageListRef>>;

export default MessageList;
