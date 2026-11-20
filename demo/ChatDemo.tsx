import React, {
  Suspense,
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Chat, useMessages } from '@src/index';
import type {
  ChatComposerOptions,
  ChatMessage,
  ChatRef,
  ComposerQuote,
  FetchMentions,
  MentionItem,
  MessageAction,
  MessagePosition,
  MessageQuote,
  MessageTemplate,
  MessageThinkingConfig,
  Segment,
} from '@src/index';

const MOCK_MEMBERS: MentionItem[] = [
  { id: 'u-1', label: '张三' },
  { id: 'u-2', label: '李四' },
  { id: 'u-3', label: '王五' },
  { id: 'u-4', label: '赵六' },
  { id: 'u-5', label: '孙七' },
];

/** mock 异步数据源：模拟 300ms 网络延迟 */
const mockFetchMentions: FetchMentions = (query: string): Promise<MentionItem[]> => {
  return new Promise<MentionItem[]>((resolve: (value: MentionItem[]) => void): void => {
    window.setTimeout((): void => {
      const keyword = query.trim().toLowerCase();
      const matched = keyword
        ? MOCK_MEMBERS.filter((member: MentionItem): boolean => {
            return member.label.toLowerCase().indexOf(keyword) !== -1;
          })
        : MOCK_MEMBERS;
      resolve(matched);
    }, 300);
  });
};

const SELF_AVATAR = '我';
const OTHER_AVATAR = '李';

interface MockLine {
  position: MessagePosition;
  content: string;
  /** thinking 模板的最终回答 */
  result?: string;
  /** 与上一条消息的间隔分钟数，用于演示时间标签的自动隐藏 */
  gapMinutes: number;
  template?: MessageTemplate;
  failed?: boolean;
  /** 自定义头像；不传时使用按 position 生成的默认头像 */
  avatar?: ReactNode;
  hideAvatar?: boolean;
  hideToolbar?: boolean;
  /** 按消息关闭时间标签，验证 showTime 控制 */
  hideTime?: boolean;
  noMore?: boolean;
  quote?: MessageQuote;
  thinking?: MessageThinkingConfig;
}

const MOCK_LINES: MockLine[] = [
  {
    position: 'left',
    content:
      '### 需求评审结论\n\n主要确认了三件事：\n\n1. 滚动定位\n2. 未读提示\n3. 失败重试\n\n> 连续消息 3 分钟内不重复展示时间，避免列表太吵。\n\n相关 API：`scrollToMessage`。',
    gapMinutes: 0,
    avatar: OTHER_AVATAR,
  },
  {
    position: 'left',
    content: '另外补充一句：**气泡颜色**和头像位置也要一起对一下。',
    gapMinutes: 1,
  },
  { position: 'left', content: '以上为历史消息', gapMinutes: 1, template: 'system' },
  {
    position: 'right',
    content: '收到，我补充一下：头像和时间需要支持按消息单独控制。',
    gapMinutes: 1,
    avatar: SELF_AVATAR,
  },
  { position: 'left', content: '没问题，我已经记到文档里了。', gapMinutes: 1, noMore: true },
  {
    position: 'left',
    content: '另外连续消息 3 分钟内不要重复展示时间，避免列表太吵。',
    gapMinutes: 4,
    hideAvatar: true,
  },
  {
    position: 'right',
    content: '这块我来处理，超出 1.5 屏才提示新消息的逻辑也一起做。',
    gapMinutes: 1,
  },
  {
    position: 'left',
    content: '好的。滚动到指定消息的 API 别忘了，后面搜索结果要跳转。',
    gapMinutes: 1,
  },
  { position: 'left', content: '测试环境今天下午会更新，可以先联调。', gapMinutes: 1 },
  { position: 'right', content: '明白，我先自测一轮，有问题同步你。', gapMinutes: 1 },
  {
    position: 'left',
    content: '文档在这里：/spec/chat/list，有空帮忙对一下。',
    gapMinutes: 4,
  },
  {
    position: 'left',
    content: '重点是气泡颜色和头像位置是否符合预期。',
    gapMinutes: 1,
    hideToolbar: true,
  },
  { position: 'right', content: '样式没问题，我调了一点间距，移动端也看过了。', gapMinutes: 2 },
  { position: 'left', content: '收到，那我按这个版本推进。', gapMinutes: 1 },
  { position: 'left', content: '失败重试按钮建议放在气泡下方，和操作栏分开。', gapMinutes: 1 },
  {
    position: 'right',
    content: '已经按这个结构实现了，发送中状态也会单独展示。',
    gapMinutes: 1,
    quote: {
      id: 'mock-15',
      content: '失败重试按钮建议放在气泡下方，和操作栏分开。',
    },
  },
  { position: 'left', content: '辛苦了，那我先去做接口联调。', gapMinutes: 4 },
  {
    position: 'right',
    content: '好，这条消息模拟发送失败，可以点重新发送看看。',
    gapMinutes: 1,
    failed: true,
  },
  { position: 'left', content: '我点了一下，状态流转正常。', gapMinutes: 1 },
  {
    position: 'left',
    content:
      '思考过程通过消息数据流入卡片：\n\n1. `content` 承载累计的思考文本；\n2. `streaming` 控制思考阶段的展开/收起；\n3. `thinking` 配置标题、耗时与默认展开。\n\n卡片内部不请求任何接口。',
    result:
      '### 结论\n\n思考卡片同时承载思考过程与最终回答：\n\n- `content`：折叠区内的思考文本；\n- `result`：折叠区下方的回答正文；\n- `streaming` / `resultStreaming` 分别控制两段内容的生成状态。',
    gapMinutes: 1,
    template: 'thinking',
    thinking: { duration: 3800 },
  },
  { position: 'left', content: '再追加几条消息，验证自动滚动和提示。', gapMinutes: 1 },
  { position: 'left', content: '这是一条间隔较久的消息，时间标签应该重新出现。', gapMinutes: 5 },
  { position: 'right', content: '收到，我继续测一下离底部很远时的新消息提示。', gapMinutes: 1 },
  {
    position: 'middle',
    content: '这是一条居中展示的消息，用于验证 middle 位置与 showTime 关闭时间标签。',
    gapMinutes: 4,
    hideAvatar: true,
    hideTime: true,
    noMore: true,
  },
];

/** 构造更多菜单数据 */
const createMoreActions = (): MessageAction[] => [
  { key: 'like', label: '点赞' },
  { key: 'favorite', label: '收藏' },
];

/** 根据 mock 文案构造初始消息，覆盖模板、时间隐藏、头像隐藏、发送失败等场景 */
const createInitialMessages = (): ChatMessage[] => {
  let timestamp = Date.now() - 60 * 60 * 1000;
  return MOCK_LINES.map((line: MockLine, index: number): ChatMessage => {
    timestamp += line.gapMinutes * 60 * 1000;
    const template = line.template ?? 'text';
    const isText = template === 'text';
    return {
      id: `mock-${index + 1}`,
      template,
      position: line.position,
      avatar: line.hideAvatar ? null : line.avatar,
      content: line.content,
      result: line.result,
      createdAt: timestamp,
      showTime: line.hideTime ? false : undefined,
      status: isText ? (line.failed ? 'failed' : 'sent') : undefined,
      quote: line.quote,
      thinking: line.thinking,
      toolbar: isText
        ? {
            show: line.hideToolbar ? false : undefined,
            more: line.noMore ? [] : createMoreActions(),
          }
        : undefined,
    };
  });
};

/** 模拟流式回复的完整文本，按 chunk 逐步追加到同一条消息 */
const STREAM_REPLY_TEXT =
  '### 流式 Markdown\n\n- **加粗**与 `行内代码`\n- [外部链接](https://example.com)\n\n```js\nconsole.log("streaming");\n```\n\n生成结束后光标消失，消息仍可引用或操作。';

/** 模拟思考过程的完整文本，同样由调用方按 chunk 写入消息数据 */
const THINKING_REPLY_TEXT =
  '先拆解一下需求：\n\n1. 卡片只负责展示，不直接请求接口；\n2. 思考文本由调用方持续写入同一条消息；\n3. 结束后关闭 `streaming` 并补充耗时。\n\n这样思考卡片与流式输出卡片可以共用同一套消息数据流。';

/** 思考结束后，最终回答在同一张卡片内继续流式输出 */
const THINKING_ANSWER_TEXT =
  '### 结论\n\n- 思考过程折叠在卡片顶部，**最终回答才是主体**；\n- 回答展示在折叠区下方，与思考过程同属一条消息；\n- 回答结束后卡片保持“已深度思考 + 回答”的结构。';

/**
 * Chat 组件 demo：承载 mock 消息、mock 提及数据源与调试控件。
 * 组件库源码只保留能力，业务模拟全部放在 demo 目录。
 */
const ChatDemo = memo(function ChatDemo(): JSX.Element {
  const { messages, appendMessage, updateMessage, removeMessage } =
    useMessages<ChatMessage>(createInitialMessages);
  const [mentionEnabled, setMentionEnabled] = useState<boolean>(true);
  const [quote, setQuote] = useState<ComposerQuote | null>(null);
  const [typing, setTyping] = useState<boolean>(false);
  const chatRef = useRef<ChatRef | null>(null);
  const timersRef = useRef<number[]>([]);

  const handleSend = useCallback(
    (segments: Segment[], sentQuote?: ComposerQuote): void => {
      const id = `local-${Date.now()}`;
      const text = segments
        .map((segment: Segment): string =>
          segment.type === 'mention' ? `@${segment.label}` : segment.content,
        )
        .join('');
      const message: ChatMessage = {
        id,
        position: 'right',
        content: text,
        status: 'sent',
        quote: sentQuote ?? undefined,
        toolbar: { more: createMoreActions() },
      };
      appendMessage(message);
      setQuote(null);

      // 模拟对方回复，验证新消息自动滚动
      const timer = window.setTimeout((): void => {
        const reply: ChatMessage = {
          id: `reply-${Date.now()}`,
          position: 'left',
          content: '收到，我这边同步看下。',
          status: 'sent',
          toolbar: { more: createMoreActions() },
        };
        appendMessage(reply);
      }, 900);
      timersRef.current.push(timer);
    },
    [appendMessage],
  );

  const handleRetry = useCallback(
    (message: ChatMessage): void => {
      updateMessage(message.id, { status: 'sent' });
    },
    [updateMessage],
  );

  const handleAction = useCallback(
    (action: MessageAction, message: ChatMessage): void => {
      if (action.key !== 'like' && action.key !== 'favorite') {
        return;
      }
      updateMessage(message.id, (item: ChatMessage): ChatMessage => {
        if (item.toolbar?.more == null) {
          return item;
        }
        return {
          ...item,
          toolbar: {
            ...item.toolbar,
            more: item.toolbar.more.map((candidate: MessageAction): MessageAction =>
              candidate.key === action.key
                ? { ...candidate, active: candidate.active !== true }
                : candidate,
            ),
          },
        };
      });
    },
    [updateMessage],
  );

  const handleQuote = useCallback((message: ChatMessage): void => {
    if (typeof message.content !== 'string') {
      return;
    }
    setQuote({ id: message.id, content: message.content });
  }, []);

  const handleCancelQuote = useCallback((): void => {
    setQuote(null);
  }, []);

  const handleAppendMessage = useCallback((): void => {
    const message: ChatMessage = {
      id: `append-${Date.now()}`,
      position: 'left',
      content: `这是一条新消息（${new Date().toLocaleTimeString()}），用于验证自动滚动和快捷提示。`,
      status: 'sent',
      toolbar: { more: createMoreActions() },
    };
    appendMessage(message);
  }, [appendMessage]);

  /** 删除最后一条消息，验证 useMessages 的按 id 删除 */
  const handleDeleteLast = useCallback((): void => {
    const lastMessage = messages[messages.length - 1];
    if (lastMessage) {
      removeMessage(lastMessage.id);
    }
  }, [messages, removeMessage]);

  /**
   * 模拟流式：把 text 按 chunk 写入指定消息的字段。
   * field 为 content 时驱动思考/正文的流式状态，为 result 时驱动思考结果的打字机状态。
   */
  const streamMessage = useCallback(
    (
      id: string,
      text: string,
      speed: number,
      field: 'content' | 'result' = 'content',
      onDone?: () => void,
    ): void => {
      let cursor = 0;
      const appendChunk = (): void => {
        cursor = Math.min(cursor + 3, text.length);
        const value = text.slice(0, cursor);
        const done = cursor >= text.length;
        updateMessage(id, (item: ChatMessage): ChatMessage => {
          if (field === 'result') {
            return { ...item, result: value, resultStreaming: !done };
          }
          return { ...item, content: value, streaming: !done };
        });
        if (!done) {
          timersRef.current.push(window.setTimeout(appendChunk, speed));
          return;
        }
        if (onDone) {
          onDone();
        }
      };
      timersRef.current.push(window.setTimeout(appendChunk, speed));
    },
    [updateMessage],
  );

  /** 模拟流式输出：先插入空内容消息，再按 chunk 追加文本，最后结束流式状态 */
  const handleSimulateStreaming = useCallback((): void => {
    const id = `stream-${Date.now()}`;
    appendMessage({
      id,
      template: 'streaming',
      position: 'left',
      content: '',
      streaming: true,
      toolbar: { more: createMoreActions() },
    });
    streamMessage(id, STREAM_REPLY_TEXT, 150);
  }, [appendMessage, streamMessage]);

  /**
   * 模拟“思考 + 回答”的完整数据流：
   * 思考文本写入 content，结束后补充耗时；
   * 最终回答写入同一条消息的 result，并继续流式输出。
   */
  const handleSimulateThinking = useCallback((): void => {
    const startedAt = Date.now();
    const thinkingId = `thinking-${startedAt}`;

    appendMessage({
      id: thinkingId,
      template: 'thinking',
      position: 'left',
      content: '',
      streaming: true,
      thinking: {},
    });

    streamMessage(thinkingId, THINKING_REPLY_TEXT, 120, 'content', (): void => {
      // 思考结束后补充耗时，回答继续写入同一张卡片的 result 字段
      updateMessage(thinkingId, (item: ChatMessage): ChatMessage => ({
        ...item,
        thinking: { duration: Date.now() - startedAt },
      }));

      streamMessage(thinkingId, THINKING_ANSWER_TEXT, 150, 'result');
    });
  }, [appendMessage, streamMessage, updateMessage]);

  const handleScrollToFirst = useCallback((): void => {
    if (chatRef.current) {
      chatRef.current.scrollToMessage('mock-1', { align: 'start' });
    }
  }, []);

  const handleToggleTyping = useCallback((): void => {
    const next = !typing;
    setTyping(next);
    if (chatRef.current) {
      chatRef.current.setTyping(next);
    }
  }, [typing]);

  const handleToggleMention = useCallback((): void => {
    setMentionEnabled((previous: boolean): boolean => !previous);
  }, []);

  const composerOptions = useMemo<ChatComposerOptions>(
    (): ChatComposerOptions => ({
      fetchData: mockFetchMentions,
      enabled: mentionEnabled,
      placeholder: '输入消息，输入 @ 可提及成员',
      rows: 3,
      quote,
      onCancelQuote: handleCancelQuote,
      trailingSlot: (
        <button type="button" className="demo-slot-btn">
          表情
        </button>
      ),
    }),
    [mentionEnabled, quote, handleCancelQuote],
  );

  // 卸载时清理模拟发送的定时器
  useEffect((): (() => void) => {
    return (): void => {
      timersRef.current.forEach((timer: number): void => {
        window.clearTimeout(timer);
      });
      timersRef.current = [];
    };
  }, []);

  return (
    <div className="demo-chat-app">
      <div className="demo-chat-toolbar">
        <label className="demo-chat-toggle">
          <input type="checkbox" checked={mentionEnabled} onChange={handleToggleMention} />
          启用 @ 触发
        </label>
        <button type="button" className="demo-chat-btn" onClick={handleScrollToFirst}>
          定位到首条消息
        </button>
        <button type="button" className="demo-chat-btn" onClick={handleAppendMessage}>
          追加一条消息
        </button>
        <button type="button" className="demo-chat-btn" onClick={handleDeleteLast}>
          删除最后一条
        </button>
        <button type="button" className="demo-chat-btn" onClick={handleSimulateThinking}>
          模拟思考 + 流式回复
        </button>
        <button type="button" className="demo-chat-btn" onClick={handleSimulateStreaming}>
          模拟流式回复
        </button>
        <button type="button" className="demo-chat-btn" onClick={handleToggleTyping}>
          模拟 Pending
        </button>
        <span className="demo-chat-tip">向上滚动后再追加，可看到新消息提示</span>
      </div>

      <div className="demo-chat-body">
        <Suspense fallback={<div className="demo-chat-loading">加载中...</div>}>
          <Chat
            ref={chatRef}
            messages={messages}
            onSend={handleSend}
            onRetry={handleRetry}
            onQuote={handleQuote}
            onAction={handleAction}
            composer={composerOptions}
          />
        </Suspense>
      </div>
    </div>
  );
});

export default ChatDemo;
