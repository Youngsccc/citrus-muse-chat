# @citrus-muse/chat

基于 React 和 TypeScript 的聊天界面组件库。提供可组合的消息列表、输入框、@提及、Markdown 渲染和流式消息展示；消息数据与业务请求由接入方管理。

## 特性

- 受控消息列表，支持发送失败重试、消息引用和自定义操作
- `text`、`system`、`pending`、`streaming`、`thinking` 多种消息模板
- Markdown 消息渲染，以及可定制的消息内容
- 输入框支持异步 @ 提及、结构化文本片段和引用内容
- 虚拟列表、滚动定位、新消息提示和打字状态
- `useMessages` 提供消息的追加、更新和删除

## 安装

需要 React 和 React DOM `^16.14.0`：

```bash
npm install @citrus-muse/chat react@^16.14.0 react-dom@^16.14.0
```

## 快速开始

```tsx
import React, { Suspense } from 'react';
import { Chat, useMessages } from '@citrus-muse/chat';
import type { ChatMessage, Segment } from '@citrus-muse/chat';
import '@citrus-muse/chat/style.css';

export function ChatExample(): JSX.Element {
  const { messages, appendMessage } = useMessages<ChatMessage>([]);

  const handleSend = (segments: Segment[]): void => {
    const content = segments
      .map((segment) => (segment.type === 'mention' ? `@${segment.label}` : segment.content))
      .join('');

    appendMessage({
      id: `${Date.now()}`,
      position: 'right',
      content,
      status: 'sent',
    });
  };

  return (
    <Suspense fallback={<div>加载中...</div>}>
      <Chat
        messages={messages}
        onSend={handleSend}
        composer={{
          enabled: false,
          fetchData: () => [],
          placeholder: '输入消息',
        }}
      />
    </Suspense>
  );
}
```

`Chat` 使用懒加载，接入时需要放在 React `Suspense` 边界内。上例关闭了 @ 提及；启用时设置 `composer.enabled`，并通过 `composer.fetchData(query, triggerChar)` 提供提及数据。组件不会发送网络请求或自动生成回复，业务方应在 `onSend` 中接入自己的消息流程。

## 主要 API

### `Chat`

| 属性 | 类型 | 说明 |
| --- | --- | --- |
| `messages` | `ChatMessage[]` | 受控消息数组，按时间正序排列 |
| `onSend` | `(segments, quote?) => void` | 发送消息回调，接收结构化内容和可选引用 |
| `composer` | `ChatComposerOptions` | 输入框配置，`fetchData` 必填 |
| `onRetry` | `(message) => void` | 点击失败消息的重试回调 |
| `onQuote` | `(message) => void` | 点击引用操作时的回调 |
| `onAction` | `(action, message) => void` | 更多菜单操作回调 |
| `renderContent` | `(message) => ReactNode` | 自定义普通消息内容 |
| `list` | `ChatListOptions` | 列表配置：虚拟滚动、预渲染数量等 |

`Chat` 可接收 `ref`，通过 `scrollToBottom()`、`scrollToMessage(id, options)` 定位消息，或通过 `setTyping(boolean)` 控制末尾的等待状态。

### 消息与模板

消息的基础结构为 `{ id, position, content }`。`position` 支持 `left`、`right`、`middle`；`template` 支持：

| 模板 | 用途 |
| --- | --- |
| `text` | 普通消息；字符串内容按 Markdown 渲染 |
| `system` | 居中的系统提示 |
| `pending` | 等待状态动画 |
| `streaming` | 流式 Markdown 消息，通过更新 `content` 和 `streaming` 驱动 |
| `thinking` | 思考过程及最终回答，通过 `content`、`result`、`streaming` 和 `resultStreaming` 驱动 |

更多消息配置见导出的 `ChatMessage`、`MessageThinkingConfig` 和 `MessageToolbarConfig` 类型。

### 其他导出

- 组件：`Composer`、`MessageList`、`Mention`
- Hooks：`useMessages`、`useTypewriter`
- 类型：`ChatProps`、`ChatRef`、`ComposerProps`、`MessageListProps`、`MentionProps`、`Segment` 等

完整类型定义可从 `@citrus-muse/chat` 导入。

## 本地开发

```bash
npm install
npm run start:dev
```

开发服务器默认运行在 `http://localhost:3000`，展示 `demo/` 中的交互示例。常用检查命令：

```bash
npm run lint
npm run typecheck
npm run build
```

## 项目结构

```text
src/
  components/   聊天、消息列表、输入框、提及及消息模板
  hooks/        消息状态和打字机 Hooks
  types/        公开组件与消息类型
  styles/       样式变量
  index.tsx     包入口及公开导出
demo/           本地交互示例
```
