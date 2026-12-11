<!--
 * @Author       : 赵景宇 zhaojy@linker.net
 * @Date         : 2022-11-23 10:58:05
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 09:40:00
 * @FilePath     : /work-attendance-web/src/components/BaseTableSearch/index.vue
 * @Description  : 表格搜索组件（Vue3 script setup 重构版）
 *
-->

<template>
	<div
		class="BaseTableSearch"
		v-bind="rootAttrs"
	>
		<BaseForm
			ref="baseFormRef"
			v-model="formData"
			:is-col="isCol"
			:disabled="disabled"
			:label-width="inlineValue ? '' : labelWidth"
			:inline="inlineValue"
			:schema="formSchema"
			:limit="limit"
			:col="col"
			:rules="rules"
			v-bind="formAttrs()"
			@change="handleChange"
		>
			<template
				v-for="item in slotsList"
				#[item]="scope"
			>
				<!-- 转发 BaseForm 提供的作用域（modelValue / componentProp），页面插槽才能拿到当前值 -->
				<slot
					:name="item"
					v-bind="scope"
				></slot>
			</template>
			<el-button
				v-if="showLimit && schema.length > limit"
				type="primary"
				link
				@click="handleLimit"
			>
				<template v-if="!showMoreSearch">
					<span class="expand-text">
						展开
						<!-- 折叠区已有非默认值时提示数量（显示在「展开」右上角） -->
						<span
							v-if="hiddenDirtyCount > 0"
							class="hidden-dirty-badge"
						>
							{{ hiddenDirtyCount }}
						</span>
					</span>
					<el-icon><ArrowDown /></el-icon>
				</template>
				<template v-else>
					收起
					<el-icon><ArrowUp /></el-icon>
				</template>
			</el-button>
			<el-button
				v-if="confirm"
				type="primary"
				:icon="Search"
				@click="handleSearch"
			>
				{{ confirmText }}
			</el-button>
			<el-button
				v-if="reset"
				:icon="Refresh"
				@click="handleReset()"
				type="primary"
				plain
			>
				{{ resetText }}
			</el-button>
			<slot name="default"></slot>
		</BaseForm>
	</div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, useAttrs, useSlots, watch, type PropType } from 'vue'
import { ArrowDown, ArrowUp, Refresh, Search } from '@element-plus/icons-vue'
import type { FormRules } from 'element-plus'
import BaseForm from '../BaseForm/index.vue'
import type { BaseFormSchema } from '../BaseForm/components'
import type { SearchSchemaItem } from '../../types/business'

defineOptions({ name: 'BaseTableSearch', inheritAttrs: false })

/** BaseForm 对外方法契约（通过 ref 调用，BaseForm 迁移后保持不变） */
interface BaseFormInstance {
	/** 获取表单当前数据（深拷贝） */
	getFormData: () => Record<string, unknown>
	/** 重置表单到初始值 */
	reset: () => void
	/** 校验并返回布尔结论（新版 BaseForm）；旧版本可能没有该方法 */
	validateSafe?: () => Promise<boolean>
	/** 旧版校验契约：通过 resolve 表单数据，不通过 reject */
	validate?: () => Promise<unknown>
}

const props = defineProps({
	schema: {
		type: Array as PropType<SearchSchemaItem[]>,
		default: () => []
	},
	labelWidth: {
		type: String,
		default: '100px'
	},
	isCol: {
		type: [Boolean, String] as PropType<boolean | string>,
		default: true
	},
	inline: {
		type: [Boolean, String] as PropType<boolean | string>,
		default: true
	},
	disabled: {
		type: Boolean,
		default: false
	},
	limit: {
		type: Number,
		default: 3
	},
	/** v-model 绑定值 */
	modelValue: {
		type: Object as PropType<Record<string, unknown>>,
		default: undefined
	},
	showLimit: {
		type: Boolean,
		default: false
	},
	/** 是否显示查询按钮 */
	confirm: {
		type: Boolean,
		default: true
	},
	/** 是否显示重置按钮 */
	reset: {
		type: Boolean,
		default: true
	},
	/** 查询按钮文案 */
	confirmText: {
		type: String,
		default: '查询'
	},
	/** 重置按钮文案 */
	resetText: {
		type: String,
		default: '重置'
	},
	/** 校验规则：配置后点击查询先校验，未通过不触发 search */
	rules: {
		type: Object as PropType<FormRules>,
		default: () => ({})
	}
})

const emit = defineEmits<{
	search: [data: Record<string, unknown> | undefined]
	reset: [data: Record<string, unknown>]
	'update:modelValue': [data: Record<string, unknown>]
}>()

const attrs = useAttrs()
const slots = useSlots()

/** BaseForm 实例（模板 ref） */
const baseFormRef = ref<BaseFormInstance | null>(null)

const formData = ref<Record<string, unknown>>({})
/** BaseForm 栅格配置（与原组件保持一致） */
const col = { xs: 24, sm: 12, md: 8, lg: 6 }
const showMoreSearch = ref(false)
const schemaList = ref<SearchSchemaItem[]>([])

/** BaseForm 的 inline 为布尔 prop；沿用旧契约允许传字符串，'false' / 空串按 false 处理 */
const inlineValue = computed<boolean>(() => {
	if (typeof props.inline === 'string') return props.inline !== 'false' && props.inline !== ''
	return props.inline
})

/** BaseForm 渲染层 schema 类型比页面配置更严格，运行时结构一致，绑定处做一次收窄转换 */
const formSchema = computed(() => schemaList.value as unknown as BaseFormSchema[])

/** 是否配置了校验规则（空对象视为未配置） */
const hasRules = computed(() => Object.keys(props.rules || {}).length > 0)

/** 需要透传给 BaseForm 的插槽名列表（排除默认插槽） */
const slotsList = computed(() => {
	const names = new Set(Object.keys(slots))
	names.delete('default')
	return [...names]
})

/**
 * 透传给 BaseForm 的属性：class / style 留在根容器，其余（size、label-position 等）交给表单
 * @returns 排除 class / style 后的属性集合
 */
function formAttrs(): Record<string, unknown> {
	const { class: _class, style: _style, ...rest } = attrs
	return rest
}

/** 根容器自身的属性：仅承接 class / style，保持原有样式透传行为 */
const rootAttrs = computed(() => ({ class: attrs.class, style: attrs.style }))

// v-model 同步：外部表单数据合并进内部 formData
watch(
	() => props.modelValue,
	(newVal) => {
		formData.value = {
			...formData.value,
			...(newVal as Record<string, unknown>)
		}
	},
	{ immediate: true, deep: true }
)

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

/**
 * 查询：配置了 rules 时先校验，未通过则中止；随后抛出 BaseForm 当前数据
 */
async function handleSearch(): Promise<void> {
	const form = baseFormRef.value
	if (hasRules.value && form) {
		// 折叠态下未渲染的项不在表单中，无法参与校验：先展开全部项再校验
		if (!showMoreSearch.value) {
			expandAllItems()
			await nextTick()
		}
		let valid = true
		if (typeof form.validateSafe === 'function') {
			valid = await form.validateSafe()
		} else if (typeof form.validate === 'function') {
			// 兼容旧版 BaseForm：通过 resolve，不通过 reject
			try {
				await form.validate()
			} catch {
				valid = false
			}
		}
		if (!valid) return
	}
	emit('search', form?.getFormData())
}

/**
 * 重置：重置 BaseForm 后抛出 reset 事件
 * @param obj 额外合并进重置结果的参数
 */
function handleReset(obj: Record<string, unknown> = {}): void {
	baseFormRef.value?.reset()
	const data = baseFormRef.value?.getFormData()
	emit('reset', { ...data, ...obj })
}

/** BaseForm 数据变化：向父组件同步最新表单数据 */
function handleChange(val: Record<string, unknown>): void {
	emit('update:modelValue', val)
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
 * 折叠区（limit 之后的字段）已改动项数量：有值且与 schema 默认值不同才算改动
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

// 对外暴露方法名与 Vue2 版本保持一致（页面通过 $refs 调用）
defineExpose({ handleSearch, handleReset, handleLimit, refreshSchemaList })
</script>

<style scoped lang="scss">
.BaseTableSearch {
	background-color: var(--el-bg-color);
	padding: 16px 16px 0;
	margin-bottom: 10px;
	flex-shrink: 0;
}
/* 「展开」文字与右侧箭头留出间距（参照示例项目 pdca/hr-performance-front） */
.expand-text {
	position: relative;
	display: inline-block;
	margin-right: 6px;
}
/* 折叠区脏值角标：定位在「展开」文字右上角，避免额外占位影响按钮宽度 */
.hidden-dirty-badge {
	position: absolute;
	top: -5px;
	right: -5px;
	transform: translate(50%, -50%);
	box-sizing: border-box;
	min-width: 16px;
	height: 16px;
	line-height: 16px;
	padding: 0 3px;
	text-align: center;
	border-radius: 8px;
	background-color: var(--el-color-danger);
	color: var(--el-color-white);
	font-size: 11px;
}
</style>
