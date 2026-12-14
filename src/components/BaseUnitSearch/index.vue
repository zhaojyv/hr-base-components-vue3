<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 08:45:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 08:45:00
 * @FilePath     : /hr-base-components-vue3/src/components/BaseUnitSearch/index.vue
 * @Description  : 单位选择通用组件（Vue3 script setup）
 *                 默认一次性查询全部单位并本地过滤，可通过 isFuzzySearch 开启远程模糊搜索；
 *                 通过 v-model:unitPk 回传主键，选中单位时抛出 change 返回适配器原始行；
 *                 选中项名称由组件内部维护用于回显，父级重置后自动清空显示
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
import { isResSuccess } from '../../utils'
import type { UnitOption } from './types'

defineOptions({ name: 'BaseUnitSearch' })

/** searchUnit 适配器签名 */
type SearchUnitAdapter = NonNullable<BaseAdapters['searchUnit']>

/** 远程搜索防抖时长（毫秒） */
const SEARCH_DEBOUNCE = 300

/**
 * 全量单位缓存：按 searchUnit 函数引用隔离（WeakMap 键为函数对象）
 * 不同接口 / 租户 / 数据权限注入不同函数时自然互不串数据；函数被回收后缓存随之释放
 */
const allUnitsCache = new WeakMap<SearchUnitAdapter, UnitOption[]>()
/** 全量单位加载中的共享请求：同一 searchUnit 的并发调用复用同一 Promise */
const allUnitsPromise = new WeakMap<SearchUnitAdapter, Promise<UnitOption[]>>()
/** 追踪引用上限：宿主传内联箭头函数时函数引用会不断变化，保留最近的若干个即可满足 clearUnitsCache */
const TRACKED_ADAPTER_LIMIT = 8
/** 已出现过的适配器引用（上限内先进先出）：clearUnitsCache 时逐个删除缓存/在途请求；
 *  上限避免强引用只增不减——被淘汰的函数可被 GC，WeakMap 缓存值随之释放 */
const knownAdapters = new Set<SearchUnitAdapter>()
/** 缓存代际：清理后在途请求返回时不得再写回缓存 */
let cacheVersion = 0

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
	change: [unit: UnitOption]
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

/** 浅拷贝适配器返回行：保留 unitPk / unitName 之外的业务字段，供 change 原样返回 */
const normalizeUnits = (list: UnitOption[]): UnitOption[] => list.map((item) => ({ ...item }))

/** 按关键字请求单位列表，失败抛出便于调用方统一提示 */
const requestUnits = async (searchUnit: SearchUnitAdapter, keyword: string): Promise<UnitOption[]> => {
	const res = await searchUnit(keyword)
	if (!res || !isResSuccess(res)) throw new Error(res?.message || '单位查询失败')
	return normalizeUnits(Array.isArray(res.data) ? res.data : [])
}

/** 取当前生效的 searchUnit 适配器：未注入时只提示一次并按空列表降级 */
let missingAdapterWarned = false
const resolveSearchUnit = (): SearchUnitAdapter | undefined => {
	const searchUnit = getAdapter(adapters.value, 'searchUnit', 'BaseUnitSearch')
	if (!searchUnit && !missingAdapterWarned) {
		missingAdapterWarned = true
		ElMessage.warning('未配置单位搜索适配器（searchUnit），单位列表不可用')
	}
	return searchUnit
}

/** 记录适配器引用（去重；超出上限按先进先出淘汰最旧引用） */
const trackKnownAdapter = (adapter: SearchUnitAdapter): void => {
	if (knownAdapters.has(adapter)) return
	if (knownAdapters.size >= TRACKED_ADAPTER_LIMIT) {
		const oldest = knownAdapters.values().next().value
		if (oldest) knownAdapters.delete(oldest)
	}
	knownAdapters.add(adapter)
}

/** 获取全量单位：按 searchUnit 引用命中缓存直接返回，加载中复用同一 Promise */
const fetchAllUnits = (searchUnit: SearchUnitAdapter): Promise<UnitOption[]> => {
	const cached = allUnitsCache.get(searchUnit)
	if (cached) return Promise.resolve(cached)
	const pending = allUnitsPromise.get(searchUnit)
	if (pending) return pending
	trackKnownAdapter(searchUnit)
	const version = cacheVersion
	const request = requestUnits(searchUnit, '')
		.then((list) => {
			// 空列表（如适配器临时返回空）或缓存已清理时不写缓存，后续仍可重新拉取
			if (version === cacheVersion && list.length > 0) allUnitsCache.set(searchUnit, list)
			return list
		})
		.finally(() => {
			// 清理后可能有新的在途请求，只删除本代际的 Promise
			if (version === cacheVersion) allUnitsPromise.delete(searchUnit)
		})
	allUnitsPromise.set(searchUnit, request)
	return request
}

/** 加载单位：关键字为空取全量缓存，否则远程模糊查询 */
const loadUnits = async (keyword: string): Promise<void> => {
	const currentId = ++requestId
	loading.value = true
	try {
		const searchUnit = resolveSearchUnit()
		const list = !searchUnit
			? []
			: keyword
				? await requestUnits(searchUnit, keyword)
				: await fetchAllUnits(searchUnit)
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
	const trimmed = keyword.trim()
	// 远程模式空关键字不请求全量：丢弃在途搜索并清空结果，避免打开下拉触发全量接口
	if (!trimmed) {
		debouncedSearch.cancel()
		requestId++
		loading.value = false
		unitOptions.value = []
		return
	}
	debouncedSearch(trimmed)
}

/** 选中单位时回填 unitPk、记录名称并抛出关联对象；清空只回传空串 */
const handleChange = (value?: string): void => {
	debouncedSearch.cancel()
	// 从展示项中查找，兼容远程结果不含当前选中项时补充的回显项
	const unit = displayOptions.value.find((item) => item.unitPk === value)
	selectedUnitName.value = unit ? unit.unitName : ''
	if (!unit) {
		// 清空时使在途请求失效，避免旧响应回填已清空的下拉
		requestId++
		loading.value = false
	}
	emit('update:unitPk', unit ? unit.unitPk : '')
	if (unit) emit('change', { ...unit })
}

// 父级清空 unitPk（重置）时清除回显名称：本地过滤模式恢复全量选项，远程模式只清空结果
watch(
	() => props.unitPk,
	(value, oldValue) => {
		if (value === oldValue) return
		if (!value) {
			requestId++
			loading.value = false
			selectedUnitName.value = ''
			if (props.isFuzzySearch) {
				unitOptions.value = []
				return
			}
			loadUnits('')
			return
		}
		// 父级直接把 unitPk 改成另一个值时，旧名称不能继续用于回显
		if (!unitOptions.value.some((item) => item.unitPk === value)) selectedUnitName.value = ''
	}
)

onMounted(() => {
	// 远程模糊搜索模式不预拉全量：避免无谓的全量请求，输入关键字后再查
	if (props.isFuzzySearch) return
	loadUnits('')
})

onBeforeUnmount(() => {
	debouncedSearch.cancel()
})

/**
 * 清空当前 searchUnit 的全量缓存
 * 数据权限变化（切换用户 / 组织）后调用，下一次取全量会重新请求
 */
function clearUnitsCache(): void {
	cacheVersion++
	knownAdapters.forEach((adapter) => {
		allUnitsCache.delete(adapter)
		allUnitsPromise.delete(adapter)
	})
	knownAdapters.clear()
}

defineExpose({ clearUnitsCache })
</script>
