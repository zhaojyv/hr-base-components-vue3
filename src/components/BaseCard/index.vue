<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 11:00:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 11:00:00
 * @FilePath     : /hr-base-components-vue3/src/components/BaseCard/index.vue
 * @Description  : 通用卡片容器（Vue3 script setup；顶部可选操作区，内容由默认插槽传入）
 *
-->
<template>
	<div class="BaseCard">
		<div
			v-if="slots.action"
			class="cardAction"
		>
			<slot name="action"></slot>
		</div>
		<slot></slot>
	</div>
</template>

<script setup lang="ts">
import { useSlots } from 'vue'

defineOptions({ name: 'BaseCard' })

const slots = useSlots()
</script>

<style scoped lang="scss">
.BaseCard {
	background: #fff;
	margin-bottom: 10px;
	padding: 18px;
	&:last-child {
		margin-bottom: 0;
	}
	.cardAction {
		margin-bottom: 10px;
	}
}
</style>
