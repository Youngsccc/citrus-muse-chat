import { lazy } from 'react';

import type { MessageTemplate } from '@src/types/message';
import type { MessageTemplateComponent } from '@src/types/list';

const Text = lazy(
  () =>
    import(
      /* webpackChunkName: "MessageTemplateText" */
      './Text'
    ),
) as unknown as MessageTemplateComponent;

const Pending = lazy(
  () =>
    import(
      /* webpackChunkName: "MessageTemplatePending" */
      './Pending'
    ),
) as unknown as MessageTemplateComponent;

const System = lazy(
  () =>
    import(
      /* webpackChunkName: "MessageTemplateSystem" */
      './System'
    ),
) as unknown as MessageTemplateComponent;

const Streaming = lazy(
  () =>
    import(
      /* webpackChunkName: "MessageTemplateStreaming" */
      './Streaming'
    ),
) as unknown as MessageTemplateComponent;

const Thinking = lazy(
  () =>
    import(
      /* webpackChunkName: "MessageTemplateThinking" */
      './Thinking'
    ),
) as unknown as MessageTemplateComponent;

const MESSAGE_TEMPLATES: Record<MessageTemplate, MessageTemplateComponent> = {
  text: Text,
  pending: Pending,
  system: System,
  streaming: Streaming,
  thinking: Thinking,
};

/** 按模板类型获取懒加载的消息模板组件 */
export function getMessageTemplate(template: MessageTemplate): MessageTemplateComponent {
  return MESSAGE_TEMPLATES[template];
}
