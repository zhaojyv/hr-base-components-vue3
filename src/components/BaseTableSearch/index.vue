<!--
 * @Author       : 赵景宇 zhaojy@linker.net
 * @Date         : 2022-11-23 10:58:05
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-15 14:52:13
 * @FilePath     : /hr-base-components-vue3/src/components/BaseTableSearch/index.vue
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
			:inline-width="inlineWidth"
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
						<!-- 折叠区有值时提示数量（显示在「展开」右上角） -->
						<span
							v-if="showHiddenDirtyBadge && hiddenDirtyCount > 0"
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
import { useSearchCollapse } from './useSearchCollapse'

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
		default: '120px'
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
	},
	/** 行内模式下控件宽度：数字按 px 处理，字符串（如 '50%'）原样使用 */
	inlineWidth: {
		type: [String, Number] as PropType<string | number>,
		default: 240
	},
	/** 是否显示折叠区脏值徽标（统计折叠区有值字段数），默认显示 */
	showHiddenDirtyBadge: {
		type: Boolean,
		default: true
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
const { showMoreSearch, schemaList, hiddenDirtyCount, refreshSchemaList, expandAllItems, handleLimit } =
	useSearchCollapse(props, formData)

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
 * 重置：重置 BaseForm 并等待 v-model 回写冲刷完成后再抛出 reset 事件
 * （宿主可在 @reset 中安全读取/覆盖绑定值，不会被延迟的初始值回写覆盖）
 * @param obj 额外合并进重置结果的参数
 */
async function handleReset(obj: Record<string, unknown> = {}): Promise<void> {
	baseFormRef.value?.reset()
	// BaseForm 重置后的 change → update:modelValue 在下一轮微任务才冲刷，先等 v-model 同步完成
	await nextTick()
	const data = baseFormRef.value?.getFormData() || {}
	// 值未变化时 BaseForm 可能不触发 change，这里显式同步一次 v-model
	emit('update:modelValue', data)
	emit('reset', { ...data, ...obj })
}

/** BaseForm 数据变化：向父组件同步最新表单数据 */
function handleChange(val: Record<string, unknown>): void {
	emit('update:modelValue', val)
}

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
/* 折叠区脏值徽标：定位在「展开」文字右上角，避免额外占位影响按钮宽度 */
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
