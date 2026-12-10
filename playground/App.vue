<template>
	<div style="padding: 24px">
		<h2>base-components-vue3 playground</h2>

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

		<h3>5. BaseAuth（未注入 hasPermission，应隐藏并 console.warn）</h3>
		<BaseAuth :permission="['TEST_CODE']">
			<el-button type="primary">不应显示</el-button>
		</BaseAuth>

		<h3>6. BaseAuth（组件级 adapter 注入，应显示）</h3>
		<BaseAuth
			:permission="['TEST_CODE']"
			:adapter="{ hasPermission: () => true }"
		>
			<el-button type="success">应显示</el-button>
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

function onOrgSubmit(payload: unknown): void {
	console.log('[playground] BaseOrgTree treeSubmit:', payload)
}
</script>
