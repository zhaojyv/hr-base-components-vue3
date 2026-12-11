# BasePreview 文件预览

文件在线预览工具：按文件类型动态挂载对应预览弹窗，支持图片、PDF（整篇 / 分页）、Word（docx）、Excel（xlsx）、视频（mp4）与 iframe 内嵌；暂不支持的类型引导下载查看。预览重依赖不进入主入口组件图，通过独立入口 `hr-base-components-vue3/preview` 使用，由宿主安装对应预览库。

> 在线预览：BasePreview 依赖 PDF/Word/Excel/视频预览库，文档站不内置，请按下方示例在业务项目中接入。

## 基础用法

```ts
import { createPreview } from 'hr-base-components-vue3/preview'

createPreview({
	fileUrl: 'https://example.com/files/report.pdf',
	fileName: '考勤报表.pdf'
})
```

分页模式预览 PDF（走 `pdf-vue3`）：

```ts
createPreview({ fileUrl, fileName, limit: true })
```

## API

`createPreview(options: PreviewOptions)`

| 参数     | 类型                   | 说明                                                                            |
| -------- | ---------------------- | ------------------------------------------------------------------------------- |
| fileUrl  | `string`               | **必填**，文件地址（也可传 blob / base64 地址）                                 |
| fileName | `string`               | 文件名；缺省取 URL 最后一段，用于类型判定与保存文件名                           |
| type     | `'iframe' \| 'window'` | `iframe` 按内嵌页预览；`window` 直接新窗口打开                                  |
| limit    | `boolean`              | 仅 PDF 生效：`true` 走分页预览（`pdf-vue3`），默认整篇预览（`@js-preview/pdf`） |

## 支持的文件类型

| 类型                              | 依赖包              | 说明                              |
| --------------------------------- | ------------------- | --------------------------------- |
| 图片（jpg/jpeg/png/gif/bmp/webp） | —                   | 弹窗内图片预览，无额外依赖        |
| 视频（mp4）                       | `xgplayer`          | 内置播放器，支持保存              |
| PDF（整篇）                       | `@js-preview/pdf`   | 支持保存                          |
| PDF（分页）                       | `pdf-vue3`          | 通过 `limit: true` 开启，带分页器 |
| Word（docx）                      | `@js-preview/docx`  | 支持保存                          |
| Excel（xlsx）                     | `@js-preview/excel` | 支持保存                          |
| iframe                            | —                   | `type: 'iframe'` 内嵌指定地址     |
| 其他                              | —                   | 确认提示后新窗口打开下载          |

## 依赖安装（可选 peer）

使用 `/preview` 入口时，按需要的文件类型安装对应 peer 依赖：

```bash
pnpm add @js-preview/pdf @js-preview/docx @js-preview/excel pdf-vue3 xgplayer
```

未安装对应依赖时，打开该类型预览会提示「预览组件加载失败」，不影响其他类型。

## 行为说明

- 预览组件通过动态 `import` 按需加载，首次打开对应类型时加载该类型依赖；
- 同时只保留一个预览实例：重复发起预览会先卸载旧实例；
- 弹窗关闭后自动卸载组件并移除挂载容器；
- 浏览器环境外（SSR）调用直接返回。
