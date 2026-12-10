<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-03-16 09:43:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-04 11:30:00
 * @FilePath     : /work-attendance-web/src/components/BaseQueryEmployeeMultiple/index.vue
 * @Description  : 根据员工类型工号、姓名模糊查询在职员工（Vue3 script setup）
 *
-->
<template>
	<el-select
		v-model="currentData"
		:placeholder="placeholder"
		:filterable="true"
		remote
		:reserve-keyword="false"
		:disabled="disabled"
		style="width: 100%"
		:loading="loading"
		:remote-method="search"
		@change="searchChange"
		value-key="value"
		v-bind="$attrs"
		:multiple="true"
	>
		<el-option
			v-for="item in options"
			:key="item.value"
			:label="item.label"
			:value="item.value"
			:disabled="item.disabled"
		>
			{{ item.label }}
		</el-option>
	</el-select>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch, type PropType } from 'vue'
import { ElMessage } from 'element-plus'
import debounce from '../../utils/debounce'
import { getAdapter, resolveAdapters } from '../../config'
import type { BaseAdapters } from '../../types/adapters'

defineOptions({ name: 'BaseQueryEmployeeMultiple', inheritAttrs: false })

interface EmployeeOption {
	staffName: string
	staffCode: string
	label: string
	value: string
	disabled?: boolean
}

const props = defineProps({
	placeholder: {
		type: String,
		default: '请选择'
	},
	/** v-model 绑定值 */
	modelValue: {
		type: [String, Array] as PropType<string | EmployeeOption[] | Array<{ staffCode: string; staffName: string }>>,
		default: undefined
	},
	disabled: {
		type: Boolean,
		default: false
	},
	// 组件级适配器（优先于全局配置）
	adapter: {
		type: Object as PropType<Partial<BaseAdapters>>,
		default: null
	}
})

const adapters = computed(() => resolveAdapters(props.adapter))

const emit = defineEmits<{
	change: [selected: Array<{ staffCode: string; staffName: string }>]
	'update:modelValue': [selected: Array<{ staffCode: string; staffName: string }>]
}>()

const loading = ref(false)
const options = ref<EmployeeOption[]>([])
const currentData = ref<string[]>([])

// 初始化防抖函数，避免每次调用重新创建
const debouncedSearch = debounce((query: string) => handleSearch(query), 300)
/** 搜索请求序号：丢弃过期响应，避免慢请求覆盖最新结果 */
let searchSeq = 0

onBeforeUnmount(() => {
	// 组件卸载时清理未执行的防抖定时器，避免卸载后回调继续修改组件状态
	debouncedSearch.cancel()
})

// v-model 同步
watch(
	() => props.modelValue,
	(val) => {
		const list = Array.isArray(val) ? (val as EmployeeOption[]) : []
		if (list.length) {
			nextTick(() => {
				currentData.value = list.map((item) => item.staffName + '-' + item.staffCode)
			})
		} else {
			currentData.value = []
			options.value = []
		}
	},
	{ immediate: true, deep: true }
)

function search(query: string): void {
	debouncedSearch(query)
}

function handleSearch(query: string): void {
	if (!query.trim()) return
	const seq = ++searchSeq
	loading.value = true
	const params = {
		keyword: query.trim()
	}
	const queryUser = getAdapter(adapters.value, 'queryUser', 'BaseQueryEmployeeMultiple')
	if (!queryUser) {
		loading.value = false
		options.value = []
		return
	}
	let request: Promise<unknown>
	try {
		request = queryUser(params)
	} catch (error) {
		// 适配器同步抛错（非 Promise 拒绝）：按查询失败分支复位，避免 loading 卡死
		console.error('[BaseQueryEmployeeMultiple] 查询失败', error)
		ElMessage.error((error as { message?: string })?.message || '查询失败')
		options.value = []
		loading.value = false
		return
	}
	request
		.then((response) => {
			if (seq !== searchSeq) return
			const list = ((response as { data?: EmployeeOption[] }).data || []) as EmployeeOption[]
			options.value = list.map((item) => {
				const text = item.staffName + '-' + item.staffCode
				return {
					...item,
					label: text,
					value: text
				}
			})
		})
		.catch((err: { message?: string }) => {
			if (seq !== searchSeq) return
			ElMessage.error(err.message || '查询失败')
			options.value = []
		})
		.finally(() => {
			if (seq === searchSeq) loading.value = false
		})
}

function searchChange(e: string[]): void {
	let selected: Array<{ staffCode: string; staffName: string }> = []
	if (e && e.length) {
		selected = (e || []).map((item) => {
			const arr = item.split('-')
			return {
				staffCode: arr[1],
				staffName: arr[0]
			}
		})
	}
	emit('change', selected)
	emit('update:modelValue', selected)
}
</script>
