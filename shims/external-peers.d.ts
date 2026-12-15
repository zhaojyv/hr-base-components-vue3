/*
 * @Description  : 可选 peer 依赖的类型垫片（本地开发/构建用，不随包发布）
 * 这些依赖由宿主按需安装：BaseBack 需要 vue-router；BasePreview 需要预览类库
 */

// vite-plugin-svg-icons 虚拟模块（包未导出 client 子路径，这里按官方 client.d.ts 声明）
declare module 'virtual:svg-icons-register'
declare module 'virtual:svg-icons-names' {
	const iconsNames: string[]
	export default iconsNames
}

declare module 'vue-router' {
	export interface Router {
		go(delta?: number): void
		push(to: unknown): void
		replace(to: unknown): void
	}
	export interface RouteLocationNormalizedLoaded {
		path: string
		[key: string]: unknown
	}
	export function useRouter(): Router | undefined
	export function useRoute(): RouteLocationNormalizedLoaded | undefined
}

declare module '@js-preview/docx'
declare module '@js-preview/excel'
declare module '@js-preview/pdf'
declare module 'pdf-vue3'
declare module 'xgplayer'
