import React, { memo } from 'react';

import { compiler } from 'markdown-to-jsx';

import { prefixClsName } from '@src/constants';
import type { MarkdownProps } from '@src/types/markdown';

import './index.less';

/**
 * 关闭原始 HTML 解析，避免消息内容注入；
 * 链接与图片地址由库内置的 sanitizer 过滤危险协议。
 */
const MARKDOWN_OPTIONS = {
  disableParsingRawHTML: true,
  wrapper: null,
};

/**
 * 消息内容 Markdown 渲染。
 *
 * 使用 markdown-to-jsx 解析为 React 节点，Text 与 Streaming 模板共用同一套排版。
 */
const Markdown = memo(function Markdown(props: MarkdownProps): JSX.Element {
  const { content } = props;
  return <div className={`${prefixClsName}-markdown`}>{compiler(content, MARKDOWN_OPTIONS)}</div>;
});

export default Markdown;
