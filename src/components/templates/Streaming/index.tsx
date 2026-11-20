import React, { memo } from 'react';
import { prefixClsName } from '@src/constants';
import type { MessageTemplateProps } from '@src/types/list';
import { useTypewriter } from '@src/hooks/useTypewriter';
import Markdown from '@src/components/Markdown';
import './index.less';

/**
 * 流式消息模板（打字机效果）。
 *
 * 只负责把当前已收到的文本交给通用 useTypewriter 逐字展示；
 * 流式连接与状态由调用方维护，持续更新同一条消息的 content 即可驱动。
 * 已展示的文本按 Markdown 渲染，未闭合的语法也能优雅降级。
 */
const Streaming = memo(function Streaming(props: MessageTemplateProps): JSX.Element {
  const { message } = props;
  const content = typeof message.content === 'string' ? message.content : '';
  const streaming = message.streaming === true;
  const { text } = useTypewriter(content, { animateOnMount: streaming });

  return (
    <div className={`${prefixClsName}-message-streaming`} aria-busy={streaming}>
      <Markdown content={text} />
    </div>
  );
});

export default Streaming;
