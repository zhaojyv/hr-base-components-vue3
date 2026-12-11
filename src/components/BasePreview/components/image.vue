<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 08:45:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 08:45:00
 * @FilePath     : /hr-base-components-vue3/src/components/BasePreview/components/image.vue
 * @Description  : 图片预览（替代外部 ImageViewer：PreviewShell + img，关闭时清空地址）
 *
-->
<template>
	<PreviewShell
		:url="props.url"
		@closed="handleClosed"
	>
		<div class="imageBody">
			<img
				:src="props.url"
				:alt="props.name || '图片预览'"
				class="previewImage"
			/>
		</div>
	</PreviewShell>
</template>

<script setup lang="ts">
import PreviewShell from './PreviewShell.vue'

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

/** 关闭后由外壳清空地址，这里只上报给入口 */
const handleClosed = (): void => {
	emit('closed')
}
</script>

<style scoped lang="scss">
.imageBody {
	display: flex;
	align-items: center;
	justify-content: center;
	height: 100%;
	width: 100%;
	background-color: var(--el-fill-color-light);
}

.previewImage {
	max-width: 100%;
	max-height: 100%;
	object-fit: contain;
}
</style>
