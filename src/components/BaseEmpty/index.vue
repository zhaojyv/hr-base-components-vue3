<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2024-10-31 20:50:32
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-04 09:43:00
 * @FilePath     : /work-attendance-web/src/components/BaseEmpty/index.vue
 * @Description  : 空状态组件（Vue3 script setup，基于 el-empty 统一空态样式）
 *
-->
<template>
	<div class="BaseEmpty">
		<el-empty
			v-if="isShowImage"
			:description="description"
			:image-size="size"
			:image="emptyImage"
		>
			<slot></slot>
		</el-empty>
	</div>
</template>

<script setup lang="ts">
import { ElEmpty } from 'element-plus'
import emptyImage from '../../assets/img/empty.png'

defineOptions({ name: 'BaseEmpty' })

defineProps({
	/** 空态图片尺寸（px） */
	size: {
		type: Number,
		default: 160
	},
	/** 空态描述文字 */
	description: {
		type: String,
		default: '暂无数据'
	},
	/** 是否展示空态图片（关闭后不渲染任何内容） */
	isShowImage: {
		type: Boolean,
		default: true
	}
})
</script>
<style lang="scss" scoped>
.BaseEmpty {
	// 作用域限定在组件根节点内，避免全局覆盖宿主的 el-empty 样式
	:deep(.el-empty) {
		.el-empty__image {
			opacity: 0.8;
		}
		.el-empty__description {
			line-height: 18px;
		}
	}
}
</style>
