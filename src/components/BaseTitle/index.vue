<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 11:40:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 11:40:00
 * @FilePath     : /hr-base-components-vue3/src/components/BaseTitle/index.vue
 * @Description  : 区块标题栏（Vue3 script setup；左侧色块或图标 + 标题，右侧操作区插槽）
 *
-->
<template>
	<div class="BaseTitle">
		<div
			v-if="slots.icon"
			class="icon"
		>
			<slot name="icon"></slot>
		</div>
		<div
			v-else
			class="line"
		></div>
		<div class="text">
			<slot v-if="slots.default"></slot>
			<template v-else>{{ props.title }}</template>
		</div>
		<div class="slot">
			<slot name="action"></slot>
		</div>
	</div>
</template>

<script setup lang="ts">
import { useSlots } from 'vue'

defineOptions({ name: 'BaseTitle' })

const slots = useSlots()

const props = defineProps({
	/** 标题文字（可用默认插槽覆盖） */
	title: {
		type: String,
		default: ''
	}
})
</script>

<style scoped lang="scss">
.BaseTitle {
	margin-bottom: 15px;
	display: flex;
	align-items: center;
	justify-content: space-between;
	position: relative;
	line-height: 32px;
	.line {
		height: 16px;
		width: 5px;
		background: var(--el-color-primary);
		margin-right: 10px;
	}
	.icon {
		width: 20px;
		margin-right: 10px;
		height: 20px;
		display: flex;
		align-items: center;
		justify-content: center;
		color: var(--el-color-primary);
	}
	.text {
		font-size: 16px;
		color: var(--el-color-primary);
		font-weight: bold;
		flex: 1;
	}
	.slot {
		padding-left: 20px;
	}
}
</style>
