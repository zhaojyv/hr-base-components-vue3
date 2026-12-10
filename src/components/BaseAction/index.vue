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
	background: #ffffff;
	display: inline-flex;
	align-items: center;
	flex-wrap: wrap;
	margin-bottom: 10px;
	:deep(button) {
		display: inline-block;
	}
	:deep(.el-input) {
		width: 50px;
	}
}
</style>
