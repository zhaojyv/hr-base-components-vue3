<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-25 09:00:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-25 09:00:00
 * @FilePath     : /hr-base-components-vue3/src/components/BasePreview/components/PreviewDialog.vue
 * @Description  : 命令式预览弹窗（BaseDialog 包裹内嵌 BasePreview，底部提供关闭按钮）
 *
-->
<template>
	<BaseDialog
		v-model="visible"
		title="预览"
		width="90%"
		:show-confirm="false"
		close-text="关闭"
		@closed="emit('closed')"
	>
		<BasePreview
			ref="previewRef"
			class="previewDialogContent"
		/>
	</BaseDialog>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import BaseDialog from '../../BaseDialog/index.vue'
import BasePreview from '../index.vue'
import type { BasePreviewInstance, PreviewOptions } from '../types'

defineOptions({ name: 'PreviewDialog' })

const emit = defineEmits<{
	/** 弹窗关闭动画结束 */
	closed: []
}>()

const visible = ref(false)
const previewRef = ref<BasePreviewInstance | null>(null)

/** 等待内嵌 BasePreview 挂载的调用方 */
const previewWaiters = new Set<(instance: BasePreviewInstance | null) => void>()

function settlePreviewWaiters(instance: BasePreviewInstance | null): void {
	previewWaiters.forEach((resolve) => resolve(instance))
	previewWaiters.clear()
}

watch(previewRef, (instance) => {
	if (instance) settlePreviewWaiters(instance)
})

onBeforeUnmount(() => {
	settlePreviewWaiters(null)
})

/** 等待弹窗内容渲染出内嵌 BasePreview；组件卸载时返回 null */
function waitForPreview(): Promise<BasePreviewInstance | null> {
	if (previewRef.value) return Promise.resolve(previewRef.value)
	return new Promise((resolve) => {
		previewWaiters.add(resolve)
	})
}

/**
 * 打开弹窗并加载预览内容
 * @param options 预览参数
 * @returns 是否成功展示预览
 */
async function open(options: PreviewOptions): Promise<boolean> {
	visible.value = true
	// BaseDialog 使用 destroy-on-close，需等弹窗内容渲染出内嵌 BasePreview 后再调用 open
	const preview = await waitForPreview()
	if (!preview) {
		visible.value = false
		return false
	}
	const opened = await preview.open(options)
	if (!opened) visible.value = false
	return opened
}

defineExpose({ open })
</script>

<style scoped lang="scss">
/* 与 BaseDialog 内容区最大高度（70vh 扣除头部 40px、内容区上下内边距 40px 与底栏 52px）保持一致 */
.previewDialogContent {
	height: calc(70vh - 132px);
}
</style>
