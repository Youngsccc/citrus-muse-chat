import React, { memo } from 'react';
import { prefixClsName } from '@src/constants';
import type { MessageCardProps } from '@src/types/list';

/**
 * 系统消息卡片：居中、小字号、无背景，用于提示/分割类文案。
 */
const SystemCard = memo(function SystemCard(props: MessageCardProps): JSX.Element {
  const { message } = props;
  return <div className={`${prefixClsName}-message-system`}>{message.content}</div>;
});

export default SystemCard;
