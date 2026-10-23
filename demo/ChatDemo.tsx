import React, { Suspense, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chat } from '@src/index';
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
  /** 与上一条消息的间隔分钟数，用于演示时间标签的自动隐藏 */
  gapMinutes: number;
  template?: MessageTemplate;
  failed?: boolean;
  hideAvatar?: boolean;
  hideToolbar?: boolean;
  noMore?: boolean;
  quote?: MessageQuote;
}

const MOCK_LINES: MockLine[] = [
  {
    position: 'left',
    content: '昨天的需求评审我整理了一版结论，你看下有没有遗漏。',
    gapMinutes: 0,
  },
  {
    position: 'left',
    content: '主要确认了三件事：滚动定位、未读提示、失败重试。',
    gapMinutes: 1,
  },
  { position: 'left', content: '以上为历史消息', gapMinutes: 1, template: 'system' },
  {
    position: 'right',
    content: '收到，我补充一下：头像和时间需要支持按消息单独控制。',
    gapMinutes: 1,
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
  { position: 'left', content: '再追加几条消息，验证自动滚动和提示。', gapMinutes: 1 },
  { position: 'left', content: '这是一条间隔较久的消息，时间标签应该重新出现。', gapMinutes: 5 },
  { position: 'right', content: '收到，我继续测一下离底部很远时的新消息提示。', gapMinutes: 1 },
  {
    position: 'middle',
    content: '这是一条居中展示的消息，用于验证 middle 位置。',
    gapMinutes: 4,
    hideAvatar: true,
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
      user:
        template === 'system'
          ? undefined
          : {
              role: line.position === 'right' ? 'user' : 'robot',
              avatar: line.hideAvatar
                ? undefined
                : line.position === 'right'
                  ? SELF_AVATAR
                  : OTHER_AVATAR,
            },
      content: line.content,
      createdAt: timestamp,
      status: isText ? (line.failed ? 'failed' : 'sent') : undefined,
      quote: line.quote,
      toolbar: isText
        ? {
            show: line.hideToolbar ? false : undefined,
            more: line.noMore ? [] : createMoreActions(),
          }
        : undefined,
    };
  });
};

/**
 * Chat 组件 demo：承载 mock 消息、mock 提及数据源与调试控件。
 * 组件库源码只保留能力，业务模拟全部放在 demo 目录。
 */
const ChatDemo = memo(function ChatDemo(): JSX.Element {
  const [messages, setMessages] = useState<ChatMessage[]>(createInitialMessages);
  const [mentionEnabled, setMentionEnabled] = useState<boolean>(true);
  const [quote, setQuote] = useState<ComposerQuote | null>(null);
  const [typing, setTyping] = useState<boolean>(false);
  const chatRef = useRef<ChatRef | null>(null);
  const timersRef = useRef<number[]>([]);

  // 卸载时清理模拟发送的定时器
  useEffect((): (() => void) => {
    return (): void => {
      timersRef.current.forEach((timer: number): void => {
        window.clearTimeout(timer);
      });
      timersRef.current = [];
    };
  }, []);

  const handleSend = useCallback((segments: Segment[], sentQuote?: ComposerQuote): void => {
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
      createdAt: Date.now(),
      status: 'sent',
      user: { role: 'user', avatar: SELF_AVATAR },
      quote: sentQuote ?? undefined,
      toolbar: { more: createMoreActions() },
    };
    setMessages((previous: ChatMessage[]): ChatMessage[] => previous.concat(message));
    setQuote(null);

    // 模拟对方回复，验证新消息自动滚动
    const timer = window.setTimeout((): void => {
      const reply: ChatMessage = {
        id: `reply-${Date.now()}`,
        position: 'left',
        content: '收到，我这边同步看下。',
        createdAt: Date.now(),
        status: 'sent',
        user: { role: 'robot', avatar: OTHER_AVATAR },
        toolbar: { more: createMoreActions() },
      };
      setMessages((previous: ChatMessage[]): ChatMessage[] => previous.concat(reply));
    }, 900);
    timersRef.current.push(timer);
  }, []);

  const handleRetry = useCallback((message: ChatMessage): void => {
    setMessages((previous: ChatMessage[]): ChatMessage[] =>
      previous.map((item: ChatMessage): ChatMessage =>
        item.id === message.id ? { ...item, status: 'sent' } : item,
      ),
    );
  }, []);

  const handleAction = useCallback((action: MessageAction, message: ChatMessage): void => {
    if (action.key !== 'like' && action.key !== 'favorite') {
      return;
    }
    setMessages((previous: ChatMessage[]): ChatMessage[] =>
      previous.map((item: ChatMessage): ChatMessage => {
        if (item.id !== message.id || item.toolbar?.more == null) {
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
      }),
    );
  }, []);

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
      createdAt: Date.now(),
      status: 'sent',
      user: { role: 'robot', avatar: OTHER_AVATAR },
      toolbar: { more: createMoreActions() },
    };
    setMessages((previous: ChatMessage[]): ChatMessage[] => previous.concat(message));
  }, []);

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
