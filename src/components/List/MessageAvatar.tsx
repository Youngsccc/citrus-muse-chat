import React, { memo } from 'react';
import { prefixClsName } from '@src/constants';
import type { MessageAvatarProps } from '@src/types/list';

/**
 * 消息头像容器：渲染调用方传入的自定义头像节点。
 * 固定圆形尺寸，不因头像内容变化造成列表抖动。
 */
const MessageAvatar = memo(function MessageAvatar(props: MessageAvatarProps): JSX.Element {
  return <div className={`${prefixClsName}-message-avatar`}>{props.avatar}</div>;
});

export default MessageAvatar;
