import type { ForwardRefExoticComponent, RefAttributes } from 'react';
import { lazy } from 'react';
import type { ChatProps, ChatRef } from '@src/types/chat';

/**
 * Chat 组件懒加载入口。
 * 调用方需提供 Suspense 边界；通过 ref 可使用 scrollToBottom / scrollToMessage。
 */
const Chat = lazy(
  () =>
    import(
      /* webpackChunkName: "Chat" */
      './Content'
    ),
) as unknown as ForwardRefExoticComponent<ChatProps & RefAttributes<ChatRef>>;

export default Chat;
