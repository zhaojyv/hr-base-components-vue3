<template>
	<div style="padding: 24px">
		<h2>hr-base-components-vue3 playground</h2>

		<h3>1. BaseTip（纯通用）</h3>
		<BaseTip>BaseTip 提示条渲染正常</BaseTip>

		<h3>2. BaseTable（纯数据模式）</h3>
		<BaseTable
			:data="tableData"
			:columns="tableColumns"
		/>

		<h3>3. BaseOrgTree（注入 getUserOrgTree 适配器）</h3>
		<BaseOrgTree @treeSubmit="onOrgSubmit" />

		<h3>4. BaseFuzzyMatchEmp（注入 fuzzyMatch 适配器）</h3>
		<BaseFuzzyMatchEmp
			v-model="emp"
			:params="{}"
			placeholder="输入关键字触发模拟查询"
		/>

		<h3>5. BaseAuth（treeData 命中 attendance:export，应显示）</h3>
		<BaseAuth
			:permission="['attendance:export']"
			:tree-data="authTree"
		>
			<el-button type="primary">应显示</el-button>
		</BaseAuth>

		<h3>6. BaseAuth（treeData 不含 attendance:delete，应隐藏）</h3>
		<BaseAuth
			:permission="['attendance:delete']"
			:tree-data="authTree"
		>
			<el-button type="success">不应显示</el-button>
		</BaseAuth>
	</div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const tableData = ref([
	{ id: 1, name: '张三', dept: '研发部' },
	{ id: 2, name: '李四', dept: '运营部' }
])
const tableColumns = ref([
	{ prop: 'name', label: '姓名' },
	{ prop: 'dept', label: '部门' }
])
const emp = ref('')

// 模拟权限树（含分组父节点，验证 children 递归匹配）
const authTree = ref([
	{
		systemCode: 'DEMO',
		children: [{ systemCode: 'DEMO', permissionUrl: 'attendance:export' }]
	}
])

function onOrgSubmit(payload: unknown): void {
	console.log('[playground] BaseOrgTree treeSubmit:', payload)
}
</script>
