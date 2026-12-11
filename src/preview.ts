/*
 * @Description  : 文件预览独立入口（重依赖可选 peer + 子组件动态加载，不进入主入口组件图）
 * 宿主用法：import { createPreview } from 'hr-base-components-vue3/preview'
 */
export { createPreview } from './components/BasePreview/index'
export type { PreviewOptions } from './components/BasePreview/index'
