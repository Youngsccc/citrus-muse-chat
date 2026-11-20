export interface UseTypewriterOptions {
  /** 每个字符的展示间隔（毫秒），默认 24 */
  interval?: number;
  /**
   * 首屏已有文本是否也逐字展示。
   * 默认 false，直接展示完整文本；流式生成中的消息可传 true 从头播放。
   */
  animateOnMount?: boolean;
}

export interface UseTypewriterResult {
  /** 当前应展示的文本 */
  text: string;
  /** 是否仍有字符待展示 */
  typing: boolean;
}
