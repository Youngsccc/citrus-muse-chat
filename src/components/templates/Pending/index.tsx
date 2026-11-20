import React, { memo } from 'react';
import { prefixClsName } from '@src/constants';
import type { MessageTemplateProps } from '@src/types/list';
import './index.less';

/**
 * Pending 消息模板：三个渐变点循环呼吸，用于表达“等待中”。
 * 仅负责动画内容，气泡背景由消息行统一提供。
 */
const Pending = memo(function Pending(_props: MessageTemplateProps): JSX.Element {
  return (
    <span className={`${prefixClsName}-message-pending`} role="status" aria-label="正在等待">
      <span className={`${prefixClsName}-message-pending-dot`} aria-hidden="true" />
      <span className={`${prefixClsName}-message-pending-dot`} aria-hidden="true" />
      <span className={`${prefixClsName}-message-pending-dot`} aria-hidden="true" />
    </span>
  );
});

export default Pending;
