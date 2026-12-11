<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 08:45:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 08:45:00
 * @FilePath     : /hr-base-components-vue3/src/components/BaseUnitSearch/index.vue
 * @Description  : 单位选择通用组件（Vue3 script setup）
 *                 默认一次性查询全部单位并本地过滤，可通过 isFuzzySearch 开启远程模糊搜索；
 *                 对外只暴露 unitPk（v-model:unitPk），选中项名称由组件内部维护用于回显，父级重置后自动清空显示
-->
<template>
	<el-select
		:model-value="unitPk"
		filterable
		:remote="isFuzzySearch"
		:remote-show-suffix="isFuzzySearch"
		clearable
		:placeholder="placeholder"
		:loading="loading"
		style="width: 100%"
		:remote-method="handleSearch"
		@change="handleChange"
	>
		<el-option
			v-for="item in displayOptions"
			:key="item.unitPk"
			:label="item.unitName"
			:value="item.unitPk"
		/>
	</el-select>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch, type PropType } from 'vue'
import { ElMessage } from 'element-plus'
import { getAdapter, resolveAdapters } from '../../config'
import type { BaseAdapters } from '../../types/adapters'
import debounce from '../../utils/debounce'

defineOptions({ name: 'BaseUnitSearch' })

/** 单位列表项（适配器 searchUnit 返回） */
interface UnitOption {
	/** 单位链路编号 */
	unitPk: string
	/** 单位名称 */
	unitName: string
}

/** 远程搜索防抖时长（毫秒） */
const SEARCH_DEBOUNCE = 300

/** 全量单位缓存：多 Tab/多实例复用，避免每次挂载重复请求 */
let allUnitsCache: UnitOption[] | null = null
/** 全量单位加载中的共享请求：并发调用复用同一 Promise */
let allUnitsPromise: Promise<UnitOption[]> | null = null

const props = defineProps({
	/** 单位链路编号（查询参数） */
	unitPk: {
		type: String,
		default: ''
	},
	/** 占位提示 */
	placeholder: {
		type: String,
		default: '请输入单位名称'
	},
	/** 是否启用远程模糊搜索：默认 false，一次性查询全部单位后本地过滤 */
	isFuzzySearch: {
		type: Boolean,
		default: false
	},
	// 组件级适配器（优先于全局配置）
	adapter: {
		type: Object as PropType<Partial<BaseAdapters>>,
		default: null
	}
})

const emit = defineEmits<{
	'update:unitPk': [value: string]
}>()

const adapters = computed(() => resolveAdapters(props.adapter))

/** 下拉选项 */
const unitOptions = ref<UnitOption[]>([])
const loading = ref(false)
/** 当前选中单位名称：选项列表中缺少该 unitPk 时用于回显，避免只显示编码 */
const selectedUnitName = ref('')
/** 请求序号：丢弃过期搜索结果，避免快速输入时选项错乱 */
let requestId = 0

/** 下拉选项：远程结果中缺少当前选中单位时补充回显项，避免选中后只显示 unitPk */
const displayOptions = computed<UnitOption[]>(() => {
	if (!props.unitPk) return unitOptions.value
	if (unitOptions.value.some((item) => item.unitPk === props.unitPk)) return unitOptions.value
	return [{ unitPk: props.unitPk, unitName: selectedUnitName.value || props.unitPk }, ...unitOptions.value]
})

/** 字段裁剪，仅保留组件需要的单位编号与名称 */
const normalizeUnits = (list: Array<{ unitPk: string; unitName: string }>): UnitOption[] =>
	list.map((item) => ({ unitPk: item.unitPk, unitName: item.unitName }))

/** 按关键字请求单位列表，失败抛出便于调用方统一提示 */
const requestUnits = async (keyword: string): Promise<UnitOption[]> => {
	const searchUnit = getAdapter(adapters.value, 'searchUnit', 'BaseUnitSearch')
	if (!searchUnit) {
		// 未注入适配器时保持空列表，由调用方感知配置缺失
		ElMessage.warning('未配置单位搜索适配器（searchUnit），单位列表不可用')
		return []
	}
	const res = await searchUnit(keyword)
	if (res.status !== 0) throw new Error(res.message || '单位查询失败')
	return normalizeUnits(res.data || [])
}

/** 获取全量单位：命中缓存直接返回，加载中复用同一 Promise */
const fetchAllUnits = (): Promise<UnitOption[]> => {
	if (allUnitsCache) return Promise.resolve(allUnitsCache)
	if (!allUnitsPromise) {
		allUnitsPromise = requestUnits('')
			.then((list) => {
				if (list.length > 0) {
					allUnitsCache = list
				} else {
					// 适配器缺失时返回空列表：不写缓存，补齐适配器后仍可重新拉取
					allUnitsPromise = null
				}
				return list
			})
			.catch((error) => {
				allUnitsPromise = null
				throw error
			})
	}
	return allUnitsPromise
}

/** 加载单位：关键字为空取全量缓存，否则远程模糊查询 */
const loadUnits = async (keyword: string): Promise<void> => {
	const currentId = ++requestId
	loading.value = true
	try {
		const list = keyword ? await requestUnits(keyword) : await fetchAllUnits()
		if (currentId !== requestId) return
		unitOptions.value = list
	} catch (error) {
		if (currentId === requestId) {
			ElMessage.error(error instanceof Error ? error.message : '单位列表加载失败')
		}
	} finally {
		if (currentId === requestId) loading.value = false
	}
}

/** 输入关键字：防抖后触发远程搜索（未开启远程搜索时由 el-select 本地过滤） */
const debouncedSearch = debounce((keyword: string) => {
	loadUnits(keyword)
}, SEARCH_DEBOUNCE)

const handleSearch = (keyword: string): void => {
	if (!props.isFuzzySearch) return
	debouncedSearch(keyword)
}

/** 选中/清空单位时回填 unitPk，并记录选中名称用于回显 */
const handleChange = (value?: string): void => {
	debouncedSearch.cancel()
	// 从展示项中查找，兼容远程结果不含当前选中项时补充的回显项
	const unit = displayOptions.value.find((item) => item.unitPk === value)
	selectedUnitName.value = unit ? unit.unitName : ''
	emit('update:unitPk', unit ? unit.unitPk : '')
}

// 父级清空 unitPk（重置）时恢复全部单位并清除回显名称
watch(
	() => props.unitPk,
	(value, oldValue) => {
		if (!value && oldValue) {
			selectedUnitName.value = ''
			loadUnits('')
		}
	}
)

onMounted(() => {
	loadUnits('')
})

onBeforeUnmount(() => {
	debouncedSearch.cancel()
})
</script>
