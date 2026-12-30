<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-25 09:00:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-25 09:00:00
 * @FilePath     : /hr-base-components-vue3/src/components/BasePreview/index.vue
 * @Description  : 文件内嵌预览组件（ref 暴露 open / close，预览内容直接渲染在当前 DOM 位置；命令式弹窗由 BaseDialog 包裹）
 *
-->
<template>
	<div
		class="BasePreview"
		:style="containerStyle"
	>
		<component
			:is="previewComponent"
			v-if="previewComponent"
			:key="previewKey"
			:url="previewUrl"
			:name="previewName"
		/>
	</div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, type Component } from 'vue'
import { ElMessage } from 'element-plus'
import { confirmDownload, isClient, resolvePreview } from './utils'
import type { PreviewOptions } from './types'

defineOptions({ name: 'BasePreview' })

const props = withDefaults(
	defineProps<{
		/** 预览容器宽度（任意 CSS 宽度值） */
		width?: string
		/** 预览容器高度（任意 CSS 高度值） */
		height?: string
	}>(),
	{
		width: '100%',
		height: '100%'
	}
)

/** 容器尺寸：默认撑满父容器（100%），宿主可通过 props 指定 */
const containerStyle = computed<Record<string, string>>(() => ({
	width: props.width,
	height: props.height
}))

const emit = defineEmits<{
	/** 预览内容被 close() 清理后触发 */
	closed: []
}>()

const previewComponent = shallowRef<Component | null>(null)
const previewUrl = ref('')
const previewName = ref('')
const previewKey = ref(0)
/** 预览序号：打开 / 关闭 / 卸载都会递增，旧加载任务按序号丢弃 */
let previewSeq = 0

/** 清理当前预览（previewComponent 置空后子组件随之卸载并释放资源） */
function clearPreview(): void {
	previewComponent.value = null
	previewUrl.value = ''
	previewName.value = ''
}

/**
 * 在当前 DOM 位置打开内嵌预览（参数与行为同命令式 createPreview）
 * @param options 预览参数
 * @returns 预览内容成功挂载或新窗口已打开返回 true；校验失败、加载失败或不支持的类型返回 false
 */
async function open(options: PreviewOptions): Promise<boolean> {
	if (!isClient) return false
	const action = resolvePreview(options)
	if (action.kind === 'invalid') {
		ElMessage.warning(action.message)
		return false
	}
	if (action.kind === 'window') {
		// noopener/noreferrer：新窗口无法通过 window.opener 反向控制当前页面
		window.open(action.url, '_blank', 'noopener,noreferrer')
		return true
	}
	if (action.kind === 'unsupported') {
		confirmDownload(action.url)
		return false
	}
	const seq = ++previewSeq
	clearPreview()
	let component: Component
	try {
		const module = await action.loader()
		component = module.default
	} catch (error) {
		if (seq !== previewSeq) return false
		// 动态加载失败通常是宿主未安装对应预览依赖，需显式提示而非静默失败
		console.error('[BasePreview] 预览组件加载失败', error)
		ElMessage.error('预览组件加载失败，请确认已安装对应的预览依赖')
		return false
	}
	if (seq !== previewSeq) return false
	previewUrl.value = action.options.fileUrl
	previewName.value = action.options.fileName
	previewComponent.value = component
	previewKey.value += 1
	return true
}

/** 关闭当前预览：清空内容并释放子组件资源；加载中则取消加载 */
function close(): void {
	previewSeq += 1
	const hadPreview = !!previewComponent.value
	clearPreview()
	if (hadPreview) emit('closed')
}

onBeforeUnmount(() => {
	previewSeq += 1
	clearPreview()
})

defineExpose({ open, close })
</script>

<style scoped lang="scss">
.BasePreview {
	display: flex;
	flex-direction: column;
}
</style>
