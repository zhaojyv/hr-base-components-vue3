/*
 * @Description  : 内置 SVG 图标注册入口：导入后向 body 注入 sprite（symbolId 为 icon-[name]）
 * 宿主用法：import 'hr-base-components-vue3/svg-icons'
 * 图标源目录：src/assets/svg（由 vite-plugin-svg-icons 在构建期生成雪碧图）
 */
import 'virtual:svg-icons-register'
