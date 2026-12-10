<!--
 * @Author       : 赵景宇 zhaojy@linker.net
 * @Date         : 2022-11-23 10:58:05
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-04 09:20:00
 * @FilePath     : /work-attendance-web/src/components/BaseTableSearch/index.vue
 * @Description  : 表格搜索组件（Vue3 script setup 重构版）
 *
-->

<template>
	<div class="BaseTableSearch">
		<BaseForm
			ref="baseFormRef"
			v-model="formData"
			:is-col="isCol"
			:disabled="disabled"
			:label-width="inline ? '' : labelWidth"
			:inline="inlineValue"
			:schema="formSchema"
			:limit="limit"
			:col="col"
			@change="handleChange"
		>
			<template
				v-for="item in slotsList"
				#[item]
			>
				<slot :name="item"></slot>
			</template>
			<el-button
				v-if="showLimit && schema.length > limit"
				type="primary"
				link
				@click="handleLimit"
			>
				<template v-if="!showMoreSearch">
					<span class="expand-text">展开</span>
					<el-icon><ArrowDown /></el-icon>
				</template>
				<template v-else>
					收起
					<el-icon><ArrowUp /></el-icon>
				</template>
			</el-button>
			<el-button
				type="primary"
				:icon="Search"
				@click="handleSearch"
			>
				查询
			</el-button>
			<el-button
				:icon="Refresh"
				@click="handleReset()"
				type="primary"
				plain
			>
				重置
			</el-button>
			<slot name="default"></slot>
		</BaseForm>
	</div>
</template>

<script setup lang="ts">
import { computed, ref, watch, useSlots, type PropType } from 'vue'
import { ArrowDown, ArrowUp, Refresh, Search } from '@element-plus/icons-vue'
import BaseForm from '../BaseForm/index.vue'
import type { BaseFormSchema } from '../BaseForm/components'
import type { SearchSchemaItem } from '../../types/business'

defineOptions({ name: 'BaseTableSearch' })

/** BaseForm 对外方法契约（通过 ref 调用，BaseForm 迁移后保持不变） */
interface BaseFormInstance {
	/** 获取表单当前数据 */
	getFormData: () => Record<string, unknown>
	/** 重置表单到初始值 */
	reset: () => void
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
	}
})

const emit = defineEmits<{
	search: [data: Record<string, unknown> | undefined]
	reset: [data: Record<string, unknown>]
	'update:modelValue': [data: Record<string, unknown>]
}>()

const slots = useSlots()

/** BaseForm 实例（模板 ref） */
const baseFormRef = ref<BaseFormInstance | null>(null)

const formData = ref<Record<string, unknown>>({})
/** BaseForm 栅格配置（与原组件保持一致） */
const col = { xs: 24, sm: 12, md: 8, lg: 6 }
const showMoreSearch = ref(false)
const schemaList = ref<SearchSchemaItem[]>([])

/** BaseForm 的 inline 为布尔 prop；沿用旧契约允许传字符串，这里仅做类型收口，真值语义不变 */
const inlineValue = computed(() => props.inline as boolean)

/** BaseForm 渲染层 schema 类型比页面配置更严格，运行时结构一致，绑定处做一次收窄转换 */
const formSchema = computed(() => schemaList.value as unknown as BaseFormSchema[])

/** 需要透传给 BaseForm 的插槽名列表（排除默认插槽） */
const slotsList = computed(() => {
	const names = new Set(Object.keys(slots))
	names.delete('default')
	return [...names]
})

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

/** 查询：取 BaseForm 当前数据后抛出 search 事件（getFormData 为同步方法，直接取值） */
function handleSearch(): void {
	const data = baseFormRef.value?.getFormData()
	emit('search', data)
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

/** 展开 / 收起更多搜索项 */
function handleLimit(): void {
	showMoreSearch.value = !showMoreSearch.value
	if (showMoreSearch.value) {
		schemaList.value = props.schema
	} else {
		schemaList.value = props.schema.slice(0, props.limit)
	}
}

// 对外暴露方法名与 Vue2 版本保持一致（页面通过 $refs 调用）
defineExpose({ handleSearch, handleReset, handleLimit, refreshSchemaList })
</script>

<style scoped lang="scss">
.BaseTableSearch {
	background-color: #fff;
	padding: 16px 16px 0;
	margin-bottom: 10px;
	flex-shrink: 0;
}
/* 「展开」文字与右侧箭头留出间距（参照示例项目 pdca/hr-performance-front） */
.expand-text {
	display: inline-block;
	margin-right: 6px;
}
</style>
