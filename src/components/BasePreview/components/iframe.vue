<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 08:45:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 08:45:00
 * @FilePath     : /hr-base-components-vue3/src/components/BasePreview/components/iframe.vue
 * @Description  : iframe 内嵌预览（用于网页/第三方可直接打开的文件）
 *
-->
<template>
	<el-dialog
		v-model="dialogVisible"
		title="预览"
		append-to-body
		destroy-on-close
		width="90%"
		@closed="handleClosed"
	>
		<div
			v-if="fileUrl"
			class="previewBody"
		>
			<iframe
				:src="fileUrl"
				class="previewIframe"
				frameborder="0"
			></iframe>
		</div>
		<BaseEmpty v-else />
		<template #footer>
			<el-button
				type="primary"
				@click="dialogVisible = false"
			>
				关闭
			</el-button>
		</template>
	</el-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import BaseEmpty from '../../BaseEmpty/index.vue'

defineOptions({ name: 'IframePreview' })

const props = defineProps({
	/** 预览地址 */
	url: {
		type: String,
		default: ''
	}
})

const emit = defineEmits<{
	/** 弹框关闭完成：由入口卸载容器 */
	closed: []
}>()

const dialogVisible = ref(false)
const fileUrl = ref('')

watch(
	() => props.url,
	(newVal) => {
		if (!newVal) return
		fileUrl.value = newVal
		dialogVisible.value = true
	},
	{
		immediate: true
	}
)

const handleClosed = (): void => {
	// 先卸载 iframe 再通知入口，避免关闭后仍保持连接
	fileUrl.value = ''
	emit('closed')
}
</script>

<style scoped lang="scss">
.previewBody {
	height: 70vh;
	width: 100%;
}

.previewIframe {
	width: 100%;
	height: 100%;
	border: 0;
}
</style>
