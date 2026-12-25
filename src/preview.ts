/*
 * @Description  : 文件预览独立入口（提供 BasePreview 组件与 createPreview 命令式方法，与主入口一致；重依赖动态加载）
 * 宿主用法：import { BasePreview, createPreview } from 'hr-base-components-vue3/preview'
 */
export { default as BasePreview } from './components/BasePreview/index.vue'
export { createPreview } from './components/BasePreview/command'
export type { BasePreviewInstance, PreviewOptions } from './components/BasePreview/types'
