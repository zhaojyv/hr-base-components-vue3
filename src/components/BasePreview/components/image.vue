<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 08:45:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 08:45:00
 * @FilePath     : /hr-base-components-vue3/src/components/BasePreview/components/image.vue
 * @Description  : 图片预览（替代外部 ImageViewer：el-dialog + img，关闭时清空地址）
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
			class="previewBody imageBody"
		>
			<img
				:src="fileUrl"
				:alt="props.name || '图片预览'"
				class="previewImage"
			/>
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

defineOptions({ name: 'ImagePreview' })

const props = defineProps({
	/** 图片地址 */
	url: {
		type: String,
		default: ''
	},
	/** 文件名（用于图片 alt 描述） */
	name: {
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

/** 关闭后清空地址，避免大图常驻内存 */
const handleClosed = (): void => {
	fileUrl.value = ''
	emit('closed')
}
</script>

<style scoped lang="scss">
.previewBody {
	height: 70vh;
	width: 100%;
}

.imageBody {
	display: flex;
	align-items: center;
	justify-content: center;
	background-color: var(--el-fill-color-light);
}

.previewImage {
	max-width: 100%;
	max-height: 100%;
	object-fit: contain;
}
</style>
