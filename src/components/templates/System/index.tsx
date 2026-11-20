import React, { memo } from 'react';
import { prefixClsName } from '@src/constants';
import type { MessageTemplateProps } from '@src/types/list';
import './index.less';

/**
 * 系统消息模板：居中、小字号、无背景，用于提示/分割类文案。
 */
const System = memo(function System(props: MessageTemplateProps): JSX.Element {
  const { message } = props;
  return <div className={`${prefixClsName}-message-system`}>{message.content}</div>;
});

export default System;
