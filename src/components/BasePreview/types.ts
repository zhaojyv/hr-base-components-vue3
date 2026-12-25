/*
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-25 09:00:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-25 09:00:00
 * @FilePath     : /hr-base-components-vue3/src/components/BasePreview/types.ts
 * @Description  : BasePreview 类型定义（命令式与组件式共用）
 *
 */

/** 预览参数 */
export interface PreviewOptions {
	/** 文件地址 */
	fileUrl: string
	/** 文件名（缺省时取地址最后一段；无扩展名时按地址扩展名补齐，用于类型判定与无障碍描述） */
	fileName?: string
	/** 打开方式：iframe 内嵌预览；window 直接新窗口打开 */
	type?: 'iframe' | 'window'
	/** 是否分页预览 PDF（true 走 pdf-page 分页组件） */
	limit?: boolean
}

/** BasePreview 组件暴露的方法 */
export interface BasePreviewInstance {
	/** 打开预览；预览内容挂载或新窗口已打开返回 true，校验失败、加载失败或不支持的类型返回 false */
	open: (options: PreviewOptions) => Promise<boolean>
	/** 清空当前预览并释放子组件资源；加载中则取消加载 */
	close: () => void
}
