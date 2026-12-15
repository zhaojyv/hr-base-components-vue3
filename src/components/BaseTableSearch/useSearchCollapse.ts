/*
 * @Description  : BaseTableSearch 搜索项折叠状态（按 limit 裁剪、展开/收起与折叠区有值字段统计）
 */

import { computed, ref, watch, type Ref } from 'vue'
import type { SearchSchemaItem } from '../../types/business'

/** useSearchCollapse 读取的组件 props 子集 */
export interface SearchCollapseProps {
	schema: SearchSchemaItem[]
	showLimit: boolean
	limit: number
}

/** 值是否已填写：空串 / null / undefined / 空数组视为空，其余（含 0、false）视为已填 */
function isFilledValue(val: unknown): boolean {
	if (val === '' || val === null || val === undefined) return false
	if (Array.isArray(val)) return val.length > 0
	return true
}

/** 两个筛选项取值是否相同（数组按元素浅比较，覆盖多选字段） */
function isSameValue(a: unknown, b: unknown): boolean {
	if (Array.isArray(a) && Array.isArray(b)) {
		return a.length === b.length && a.every((item, index) => item === b[index])
	}
	return a === b
}

/**
 * 搜索项折叠状态：showLimit / limit / schema 变化时重新计算展示项，并统计折叠区有值字段数
 * @param props 组件 props 子集（只读读取，保持响应式）
 * @param formData BaseForm 的 v-model 实时表单数据
 */
export function useSearchCollapse(props: SearchCollapseProps, formData: Ref<Record<string, unknown>>) {
	const showMoreSearch = ref(false)
	const schemaList = ref<SearchSchemaItem[]>([])

	/** 按 limit 裁剪搜索项：超出时仅展示前 limit 项并显示展开按钮 */
	function refreshSchemaList(): void {
		const schema = props.schema || []
		if (props.showLimit && props.limit > 0) {
			if (schema.length > props.limit) {
				showMoreSearch.value = false
				schemaList.value = schema.slice(0, props.limit)
			} else {
				showMoreSearch.value = true
				schemaList.value = schema
			}
		} else {
			showMoreSearch.value = true
			schemaList.value = schema
		}
	}

	/** 展开全部搜索项（查询前校验未渲染项时使用） */
	function expandAllItems(): void {
		showMoreSearch.value = true
		schemaList.value = props.schema
	}

	/** 展开 / 收起更多搜索项 */
	function handleLimit(): void {
		if (showMoreSearch.value) {
			showMoreSearch.value = false
			schemaList.value = props.schema.slice(0, props.limit)
		} else {
			expandAllItems()
		}
	}

	watch(
		() => props.showLimit,
		() => {
			refreshSchemaList()
		},
		{ immediate: true }
	)

	watch(
		() => props.limit,
		() => {
			refreshSchemaList()
		}
	)

	watch(
		() => props.schema,
		() => {
			refreshSchemaList()
		},
		{ immediate: true, deep: true }
	)

	/**
	 * 折叠区（limit 之后的字段）有值项数量：有值且与 schema 默认值不同才算改动
	 * 基于 BaseForm 的 v-model 回写数据计算（formData 与表单实时同步），不依赖外部 useForm
	 */
	const hiddenDirtyCount = computed(() => {
		if (!props.showLimit || props.limit <= 0 || props.schema.length <= props.limit) return 0
		return props.schema.slice(props.limit).filter((item) => {
			const prop = item?.formItemProp?.prop
			if (typeof prop !== 'string' || !prop) return false
			const current = formData.value[prop]
			if (!isFilledValue(current)) return false
			const defaultValue = item.formItemProp?.value
			// 默认值也是空值时，只要已填写就算改动
			return isFilledValue(defaultValue) ? !isSameValue(current, defaultValue) : true
		}).length
	})

	return { showMoreSearch, schemaList, hiddenDirtyCount, refreshSchemaList, expandAllItems, handleLimit }
}
