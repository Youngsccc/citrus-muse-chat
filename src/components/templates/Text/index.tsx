import React, { memo } from 'react';
import { prefixClsName } from '@src/constants';
import type { MessageTemplateProps } from '@src/types/list';
import Markdown from '@src/components/Markdown';
import './index.less';

/**
 * 默认文本模板。
 * 消息气泡容器由 MessageItem 统一提供，模板只负责内容排版，
 * 便于后续扩展图片、文件、富文本等不同模板而保持气泡样式一致。
 *
 * 字符串内容按 Markdown 渲染，非字符串节点保持原样透传。
 */
const Text = memo(function Text(props: MessageTemplateProps): JSX.Element {
  const { message } = props;
  return (
    <div className={`${prefixClsName}-message-text`}>
      {typeof message.content === 'string' ? (
        <Markdown content={message.content} />
      ) : (
        message.content
      )}
    </div>
  );
});

export default Text;
