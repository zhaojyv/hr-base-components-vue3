<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-11-24 18:50:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-04 09:46:00
 * @FilePath     : /work-attendance-web/src/components/BaseTip/index.vue
 * @Description  : 通用提示条（Vue3 script setup；白底加粗文案容器，内容由默认插槽传入）
-->
<template>
	<div class="BaseTip">
		<slot />
	</div>
</template>
<script setup lang="ts">
defineOptions({ name: 'BaseTip' })
</script>
<style scoped lang="scss">
.BaseTip {
	padding: 10px 16px;
	background-color: var(--el-bg-color);
	margin-bottom: 10px;
	font-weight: bolder;
	line-height: 20px;
	display: flex;
	align-items: center;
	/* 插槽内容由父级编译，scoped 下必须用 :slotted 才能命中 */
	:slotted(span) {
		font-weight: bolder;
	}
}
</style>
