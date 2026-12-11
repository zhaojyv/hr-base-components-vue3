<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Description  : 权限按钮（宿主传入权限树 treeData，组件内完成匹配后控制显隐）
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
import { computed, type PropType } from 'vue'
import { checkPermissionCodes, type PermissionNode } from '../../utils/permission'

defineOptions({ name: 'BaseAuth' })

const props = defineProps({
	/** 权限标识列表 */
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
	/** 权限树（宿主从权限 store / 接口取得后传入） */
	treeData: {
		type: Array as PropType<PermissionNode[]>,
		default: () => []
	},
	/** 当前系统标识（可选；权限树混合多系统节点时传入，限定只匹配本系统节点） */
	systemCode: {
		type: String,
		default: undefined
	}
})

const show = computed(() =>
	checkPermissionCodes(props.treeData, props.systemCode, {
		codes: props.permission,
		type: props.type,
		matchType: props.matchType
	})
)
</script>

<style scoped lang="scss">
.authBtn {
	display: inline-block;
	margin-right: 10px;
	&:last-child {
		margin-right: 0;
	}
}
</style>

<style lang="scss">
/* 相邻按钮间距依赖 DOM 兄弟关系，而 slot 内容不带本组件的 scope id：
   放在 scoped 中会因选择器命中不到兄弟节点而失效，故单独使用非 scoped 样式（选择器均限定 .authBtn，不会外溢） */
.el-button + .authBtn,
.authBtn + .el-button {
	margin-left: 10px;
}
</style>
