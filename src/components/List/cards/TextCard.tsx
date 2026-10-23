import React, { memo } from 'react';
import { prefixClsName } from '@src/constants';
import type { MessageCardProps } from '@src/types/list';

/**
 * 默认文本消息卡片。
 * 消息气泡容器由 MessageItem 统一提供，卡片只负责内容排版，
 * 便于后续扩展图片、文件、富文本等不同卡片而保持气泡样式一致。
 */
const TextCard = memo(function TextCard(props: MessageCardProps): JSX.Element {
  const { message } = props;
  return <div className={`${prefixClsName}-message-text`}>{message.content}</div>;
});

export default TextCard;
