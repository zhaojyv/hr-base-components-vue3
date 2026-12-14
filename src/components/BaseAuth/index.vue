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
	},
	/**
	 * 严格系统隔离：传入 systemCode 但权限树没有任何 systemCode 字段时按无权限处理（fail-close）；
	 * 默认 false 降级为忽略过滤（兼容权限树未按系统分层的存量宿主）
	 */
	strictSystemCode: {
		type: Boolean,
		default: false
	}
})

const show = computed(() =>
	checkPermissionCodes(props.treeData, props.systemCode, {
		codes: props.permission,
		type: props.type,
		matchType: props.matchType,
		strictSystemCode: props.strictSystemCode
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

/* 相邻按钮间距：slot 内容不带本组件 scope id，且第二样式块（index2.css）不随按需样式加载，
   故用 :global 合并进 index.css，保证 .el-button 与 .authBtn 相邻时留出间距 */
:global(.el-button + .authBtn),
:global(.authBtn + .el-button) {
	margin-left: 10px;
}
</style>
