<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2025-07-28 13:50:10
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-04 09:45:00
 * @FilePath     : /work-attendance-web/src/components/BaseAction/index.vue
 * @Description  : 操作栏容器组件（Vue3 script setup，白底操作按钮容器）
 *
-->

<template>
	<div class="BaseAction">
		<slot></slot>
	</div>
</template>

<script setup lang="ts">
defineOptions({ name: 'BaseAction' })
</script>

<style lang="scss" scoped>
.BaseAction {
	padding: 10px 16px;
	background: var(--el-bg-color);
	display: inline-flex;
	align-items: center;
	flex-wrap: wrap;
	margin-bottom: 10px;
	:deep(button) {
		display: inline-block;
	}
	/* 只收敛「直接放在操作栏下的普通输入框」（如条数切换）；
	   限定直接子级 + 排除日期选择器根节点，避免命中日期 / 数字 / 选择器内部的 input */
	> :deep(.el-input:not(.el-date-editor)) {
		width: 50px;
	}
	/* 深层嵌套场景显式声明小输入框，避免影响选择器内部布局 */
	:deep(.el-input.action-small-input) {
		width: 50px;
	}
}
</style>
