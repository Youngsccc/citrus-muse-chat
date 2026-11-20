/**
 * 可参与 className 计算的值：
 * - 字符串 / 数字：直接作为类名；
 * - 数组：递归展开；
 * - 对象：值为真时保留对应键名；
 * - false / null / undefined / 布尔值：忽略。
 */
export type ClassNameValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | ClassNameValue[]
  | Record<string, boolean | null | undefined>;

/** 判断是否为“类名 -> 是否保留”的映射对象 */
function isClassNameMap(
  value: ClassNameValue,
): value is Record<string, boolean | null | undefined> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 把单个值展开并追加到结果集 */
function appendClassName(value: ClassNameValue, result: string[]): void {
  if (!value || typeof value === 'boolean') {
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item: ClassNameValue): void => appendClassName(item, result));
    return;
  }
  if (isClassNameMap(value)) {
    Object.keys(value).forEach((key: string): void => {
      if (value[key]) {
        result.push(key);
      }
    });
    return;
  }
  result.push(String(value));
}

/**
 * 拼接 className，用法与 classnames 保持一致。
 * 所有 falsy 值都会被忽略，避免在 JSX 中书写三元表达式或提前声明类名变量。
 */
export function classNames(...args: ClassNameValue[]): string {
  const result: string[] = [];
  args.forEach((arg: ClassNameValue): void => appendClassName(arg, result));
  return result.join(' ');
}

export default classNames;
