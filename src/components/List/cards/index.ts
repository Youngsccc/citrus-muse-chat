import type { ComponentType } from 'react';

import { lazy } from 'react';

import type { MessageCardProps, MessageTemplate } from '@src/types/list';

/** 消息卡片统一组件类型 */
export type MessageCardComponent = ComponentType<MessageCardProps>;

const TextCard = lazy(
  () =>
    import(
      /* webpackChunkName: "MessageCardText" */
      './TextCard'
    ),
) as unknown as MessageCardComponent;

const PendingCard = lazy(
  () =>
    import(
      /* webpackChunkName: "MessageCardPending" */
      './PendingCard'
    ),
) as unknown as MessageCardComponent;

const SystemCard = lazy(
  () =>
    import(
      /* webpackChunkName: "MessageCardSystem" */
      './SystemCard'
    ),
) as unknown as MessageCardComponent;

const MESSAGE_CARDS: Record<MessageTemplate, MessageCardComponent> = {
  text: TextCard,
  pending: PendingCard,
  system: SystemCard,
};

/** 按模板获取懒加载的消息卡片组件 */
export function getMessageCard(template: MessageTemplate): MessageCardComponent {
  return MESSAGE_CARDS[template];
}
