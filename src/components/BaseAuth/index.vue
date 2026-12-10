<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2025-09-25 13:42:16
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-04 11:00:00
 * @FilePath     : /work-attendance-web/src/components/BaseAuth/index.vue
 * @Description  : 权限按钮（hasPermission 适配器驱动，支持 $refs.check() 手动刷新）
 *
-->
<template>
	<div
		class="authBtn"
		v-if="show"
	>
		<slot />
	</div>
</template>

<script setup lang="ts">
import { computed, ref, watch, type PropType } from 'vue'
import { getAdapter, resolveAdapters } from '../../config'
import type { BaseAdapters } from '../../types/adapters'

defineOptions({ name: 'BaseAuth' })

const props = defineProps({
	permission: {
		type: Array as PropType<string[]>,
		default: () => []
	},
	// 1 单个权限 2 多个权限同时满足，3 多个权限满足一个
	type: {
		type: [String, Number] as PropType<string | number>,
		default: 1
	},
	// 匹配字段类型：url 按 permissionUrl 匹配（按钮路由，默认），code 按 permissionCode 匹配
	matchType: {
		type: String as PropType<'url' | 'code'>,
		default: 'url',
		validator: (val: string) => ['url', 'code'].includes(val)
	},
	// 组件级适配器（优先于全局配置）
	adapter: {
		type: Object as PropType<Partial<BaseAdapters>>,
		default: null
	}
})

/** 合并后的适配器（组件级优先） */
const adapters = computed(() => resolveAdapters(props.adapter))
const show = ref(false)

/** 权限判定：完全委托宿主注入的 hasPermission 适配器 */
function checkPermission(): boolean {
	if (!props.permission || props.permission.length === 0) return false
	const hasPermission = getAdapter(adapters.value, 'hasPermission', 'BaseAuth')
	if (!hasPermission) return false
	return hasPermission({ codes: props.permission, type: props.type, matchType: props.matchType })
}

watch(
	[() => props.permission, () => props.type, () => props.matchType],
	() => {
		show.value = checkPermission()
	},
	{ deep: true, immediate: true }
)

// 权限数据异步加载完成后，宿主可经 $refs 调用 check() 刷新显隐
defineExpose({ check: () => (show.value = checkPermission()) })
</script>

<style scoped lang="scss">
.authBtn {
	display: inline-block;
	margin-right: 10px;
	&:last-child {
		margin-right: 0;
	}
}
.el-button + .authBtn {
	margin-left: 10px;
}
.authBtn + .el-button {
	margin-left: 10px;
}
</style>
