# orange-chat

一个用于发布 npm 的 React + TypeScript + MobX 组件库初始化模板。

## 技术栈

- React（函数式组件）
- TypeScript（严格模式）
- MobX（状态管理）
- ESLint + Prettier（代码规范）
- tsup（打包 ESM/CJS + d.ts）

## 目录结构（参考 AngularJS 风格的分层组织）

```text
src/
  components/
    counter/
      counter.tsx
  stores/
    counter-store.ts
  index.ts
```

## 开发命令

```bash
npm run lint
npm run typecheck
npm run build
npm run start:dev
```

`npm run start:dev` 会启动 `demo/` 下的本地调试页面，用于组件开发和实时调试，并支持通过 `@src` 映射直接引用 `src` 目录源码。

## 发布到 npm

```bash
npm login
npm publish
```

发布前请先修改 `package.json` 里的 `name`、`author`、`license`、`repository` 等字段。
