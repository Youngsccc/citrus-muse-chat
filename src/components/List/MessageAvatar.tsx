import React, { memo } from 'react';
import { prefixClsName } from '@src/constants';
import { RobotIcon, UserIcon } from '@src/components/Icons';
import type { MessageAvatarProps } from '@src/types/list';

/** 按消息位置渲染统一默认头像：靠右为当前用户，靠左为对方，居中不展示 */
const DefaultAvatar = memo(function DefaultAvatar(props: {
  position: MessageAvatarProps['position'];
}): JSX.Element | null {
  if (props.position === 'middle') {
    return null;
  }
  const Icon = props.position === 'right' ? UserIcon : RobotIcon;
  return <Icon />;
});

/**
 * 消息头像容器：传入了自定义头像则原样渲染，未传入时按 position 使用默认头像。
 * 固定圆形尺寸，不因头像内容变化造成列表抖动。
 */
const MessageAvatar = memo(function MessageAvatar(props: MessageAvatarProps): JSX.Element {
  const { avatar, position } = props;
  return (
    <div className={`${prefixClsName}-message-avatar`}>
      {avatar !== undefined ? avatar : <DefaultAvatar position={position} />}
    </div>
  );
});

export default MessageAvatar;
