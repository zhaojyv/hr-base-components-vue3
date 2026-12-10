<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2023-12-01 14:53:40
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-04 09:44:00
 * @FilePath     : /work-attendance-web/src/components/BasePage/index.vue
 * @Description  : 页面容器组件（Vue3 script setup，统一页面内边距与纵向弹性布局）
 *
-->
<template>
	<div class="BasePage">
		<slot></slot>
	</div>
</template>

<script setup lang="ts">
defineOptions({ name: 'BasePage' })

defineProps({
	/** 页面标题（存量契约，当前样式下不参与渲染） */
	title: {
		type: String,
		default: ''
	},
	/** 是否固定高度（存量契约，当前样式下不参与渲染） */
	fixed: {
		type: Boolean,
		default: true
	}
})
</script>

<style lang="scss" scoped>
.BasePage {
	width: 100%;
	height: 100%;
	flex: 1;
	padding: 10px;

	box-sizing: border-box;
	display: flex;
	flex-direction: column;

	:deep(.BaseTableSearch) {
		flex-shrink: 0;
	}
	:deep(.BaseTable) {
		flex: 1;
		background-color: #ffffff;
		padding: 10px 16px;
		box-sizing: border-box;
		overflow: auto;
		.el-table {
			flex: 1;
			height: 100%;
		}
	}
}
</style>
