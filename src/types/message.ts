import type { ReactNode } from 'react';

// ==================== 基础消息数据 ====================

/** 消息位置：left 靠左、right 靠右、middle 居中 */
export type MessagePosition = 'left' | 'right' | 'middle';

/**
 * 消息模板：
 * - text：普通消息气泡（默认），字符串内容按 Markdown 渲染
 * - pending：等待中的占位消息，展示三点呼吸动画
 * - system：系统消息，居中、小字号、无气泡背景
 * - streaming：流式消息，内容按打字机效果逐字展示，并按 Markdown 渲染
 * - thinking：思考卡片，折叠展示思考过程，同一张卡片内展示最终回答
 */
export type MessageTemplate = 'text' | 'pending' | 'system' | 'streaming' | 'thinking';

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

/**
 * 思考过程卡片配置，仅 thinking 模板生效。
 * 思考文本本身通过 message.content 传入，这里只控制卡片的展示形态，
 * 组件不会主动请求任何接口。
 */
export interface MessageThinkingConfig {
  /** 自定义标题；不传时流式过程中展示“思考中”，结束后展示“已深度思考” */
  title?: string;
  /** 思考耗时（毫秒），结束后展示为“用时 X 秒” */
  duration?: number;
  /** 结束后是否默认展开，默认 false；流式过程中始终自动展开 */
  defaultExpanded?: boolean;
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
  /** 消息位置；不传时默认 left。靠右视为当前用户，靠左视为对方，middle 居中展示 */
  position?: MessagePosition;
  /**
   * 自定义头像；不传时按 position 使用内置默认头像（left 对方、right 当前用户），
   * middle / system 默认不展示头像。传 null 可关闭该条消息的头像展示。
   */
  avatar?: ReactNode;
  /**
   * 消息内容；text 用于气泡内容（string 按 Markdown 渲染，ReactNode 原样展示），
   * system 用于系统文案，streaming 用于逐字展示的文本（需为 string，按 Markdown 渲染），
   * thinking 用于思考过程的累计文本（string 按 Markdown 渲染），
   * pending 忽略
   */
  content?: ReactNode;
  /**
   * 思考结果（最终回答），仅 thinking 模板生效。
   * string 按 Markdown 渲染，ReactNode 原样展示；
   * 展示在思考过程折叠区下方，与思考过程同属一张卡片。
   */
  result?: ReactNode;
  /**
   * 消息时间戳（毫秒），可选。
   * 不传时由消息列表在消息首次出现时自动记录当前时间并缓存，调用方无需维护；
   * 历史消息可传入真实时间，用于展示对应的时间标签。
   */
  createdAt?: number;
  /**
   * 是否展示时间标签，默认 true。
   * 置为 false 时该条消息不展示时间；置为 true 时仍会遵循列表的
   * “与上一条消息间隔小于 3 分钟自动隐藏”规则。
   */
  showTime?: boolean;
  /** 发送状态，仅 text 模板且 right 位置生效，默认 sent */
  status?: MessageStatus;
  /**
   * 是否仍在生成中，streaming / thinking 模板生效。
   * - streaming：为 true 时首次挂载从空文本开始逐字展示，并在消息气泡上标记 aria-busy；
   * - thinking：为 true 时表示思考过程仍在生成，卡片自动展开并展示“思考中”，结束后自动收起。
   *
   * 组件内部不建立连接、不请求接口，调用方持续把最新累计文本写入 content 即可驱动展示。
   * thinking 模板的回答生成状态由 resultStreaming 单独控制。
   */
  streaming?: boolean;
  /**
   * 思考结果是否仍在生成中，仅 thinking 模板生效。
   * 为 true 时回答区按打字机效果逐字展示，不影响思考过程的展开/收起。
   */
  resultStreaming?: boolean;
  /** 思考过程卡片配置，仅 thinking 模板生效 */
  thinking?: MessageThinkingConfig;
  /** 消息工具栏配置，仅 text / streaming 模板生效 */
  toolbar?: MessageToolbarConfig;
  /** 引用消息，展示在气泡外部 */
  quote?: MessageQuote;
  /** 附加业务数据，透传给 text 模板的 renderContent 使用 */
  data?: unknown;
}
