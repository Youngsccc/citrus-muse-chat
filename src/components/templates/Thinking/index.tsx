import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { prefixClsName } from '@src/constants';
import { classNames } from '@src/utils/classNames';
import { ChevronDownIcon, SparkleIcon } from '@src/components/Icons';
import type { MessageTemplateProps } from '@src/types/list';
import { useTypewriter } from '@src/hooks/useTypewriter';
import Markdown from '@src/components/Markdown';
import './index.less';

/** 内容区距底部小于该像素值时视为贴底 */
const CONTENT_BOTTOM_TOLERANCE = 16;

/** 把毫秒耗时格式化为秒，最小展示 1 秒 */
function formatDuration(duration: number): string {
  const seconds = Math.max(1, Math.round(duration / 1000));
  return `${seconds} 秒`;
}

/**
 * 思考卡片：思考过程折叠展示，最终回答固定展示在折叠区下方，两者同属一张卡片。
 *
 * 纯展示组件，数据完全由消息驱动：
 * - message.content：调用方持续写入的“累计思考文本”，字符串按 Markdown 渲染；
 * - message.result：最终回答，字符串按 Markdown 渲染并在回答区逐字展示；
 * - message.streaming：思考过程是否仍在生成，控制标题状态与自动展开/收起；
 * - message.resultStreaming：回答是否仍在生成，控制回答区的打字机效果；
 * - message.thinking：标题、耗时、结束后默认展开等展示配置。
 *
 * 组件内部不建立连接、不请求接口。调用方拿到流式增量后，
 * 更新对应消息的 content / result 与 streaming / resultStreaming 即可驱动卡片变化。
 */
const Thinking = memo(function Thinking(props: MessageTemplateProps): JSX.Element {
  const { message } = props;
  const { content, streaming = false, result, resultStreaming = false } = message;
  const { title, duration, defaultExpanded = false } = message.thinking ?? {};

  const [expanded, setExpanded] = useState<boolean>(streaming || defaultExpanded);
  /** 用户是否手动操作过折叠状态，手动操作后不再自动收起 */
  const manuallyToggledRef = useRef<boolean>(false);
  const previousStreamingRef = useRef<boolean>(streaming);
  /** 思考内容滚动容器，流式过程中用于保持贴底 */
  const contentRef = useRef<HTMLDivElement | null>(null);
  /** 内容区是否处于底部，用户主动上滑后暂停自动滚动 */
  const atBottomRef = useRef<boolean>(true);

  const hasContent = useMemo(
    (): boolean => (typeof content === 'string' ? content.length > 0 : content != null),
    [content],
  );
  const hasResult = useMemo(
    (): boolean => (typeof result === 'string' ? result.length > 0 : result != null),
    [result],
  );

  /** 回答区与流式消息共用同一套打字机逻辑 */
  const { text: resultText } = useTypewriter(typeof result === 'string' ? result : '', {
    animateOnMount: resultStreaming,
  });

  const handleToggle = useCallback((): void => {
    manuallyToggledRef.current = true;
    if (!expanded) {
      atBottomRef.current = true;
    }
    setExpanded((previous: boolean): boolean => !previous);
  }, [expanded]);

  const handleContentScroll = useCallback((): void => {
    const container = contentRef.current;
    if (!container) {
      return;
    }
    const distance = container.scrollHeight - container.scrollTop - container.clientHeight;
    atBottomRef.current = distance <= CONTENT_BOTTOM_TOLERANCE;
  }, []);

  // 开始流式时自动展开；结束后若用户手动操作过或配置了默认展开，则保持当前状态
  useEffect((): void => {
    const previousStreaming = previousStreamingRef.current;
    previousStreamingRef.current = streaming;
    if (previousStreaming === streaming) {
      return;
    }
    if (streaming) {
      setExpanded(true);
      atBottomRef.current = true;
      return;
    }
    if (!manuallyToggledRef.current && !defaultExpanded) {
      setExpanded(false);
    }
  }, [streaming, defaultExpanded]);

  // 流式过程中让内容区跟随最新文本；用户上滑阅读时不打断
  useEffect((): void => {
    const container = contentRef.current;
    if (!container || !streaming || !expanded || !atBottomRef.current) {
      return;
    }
    container.scrollTop = container.scrollHeight;
  }, [content, streaming, expanded]);

  const displayTitle = title ?? (streaming ? '思考中' : '已深度思考');

  return (
    <div className={`${prefixClsName}-message-thinking`} aria-busy={streaming || resultStreaming}>
      <button
        type="button"
        className={`${prefixClsName}-message-thinking-header`}
        aria-expanded={expanded}
        onClick={handleToggle}
      >
        <span className={`${prefixClsName}-message-thinking-icon`} aria-hidden="true">
          <SparkleIcon />
        </span>
        <span
          className={classNames(`${prefixClsName}-message-thinking-title`, {
            [`${prefixClsName}-message-thinking-title--streaming`]: streaming,
          })}
        >
          {displayTitle}
        </span>
        {!streaming && duration != null && (
          <span className={`${prefixClsName}-message-thinking-duration`}>
            用时 {formatDuration(duration)}
          </span>
        )}
        <span
          className={classNames(`${prefixClsName}-message-thinking-chevron`, {
            [`${prefixClsName}-message-thinking-chevron--expanded`]: expanded,
          })}
          aria-hidden="true"
        >
          <ChevronDownIcon />
        </span>
      </button>

      {hasContent && (
        <div
          className={classNames(`${prefixClsName}-message-thinking-collapse`, {
            [`${prefixClsName}-message-thinking-collapse--expanded`]: expanded,
          })}
          aria-hidden={!expanded}
        >
          <div className={`${prefixClsName}-message-thinking-collapse-inner`}>
            <div className={`${prefixClsName}-message-thinking-body`}>
              <div
                ref={contentRef}
                className={`${prefixClsName}-message-thinking-content`}
                onScroll={handleContentScroll}
              >
                {typeof content === 'string' ? <Markdown content={content} /> : content}
              </div>
            </div>
          </div>
        </div>
      )}

      {hasResult && (
        <div className={`${prefixClsName}-message-thinking-result`}>
          {typeof result === 'string' ? <Markdown content={resultText} /> : result}
        </div>
      )}
    </div>
  );
});

export default Thinking;
