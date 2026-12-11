<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-11-27 12:00:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-04 09:30:00
 * @FilePath     : /work-attendance-web/src/components/BaseShiftSelect/index.vue
 * @Description  : 通用班次选择组件（班次名称/打卡时间，已占用班次置灰禁选；Vue3 script setup）
 *
-->
<template>
	<el-select
		v-model="selectedValue"
		:multiple="multiple"
		:disabled="disabled"
		:clearable="clearable"
		:filterable="filterable"
		:placeholder="placeholder"
		style="width: 100%"
		v-bind="$attrs"
		@update:model-value="handleValueUpdate"
	>
		<el-option
			v-for="item in optionList"
			:key="String(item.id)"
			:label="item.label"
			:value="item.id"
			:disabled="isShiftDisabled(item, disabledList)"
		>
			<span class="shift-option">
				<span class="shift-option__name">{{ item.scheduleName }}</span>
				<span
					v-if="item.timeText"
					class="shift-option__time"
				>
					{{ item.timeText }}
				</span>
			</span>
		</el-option>
	</el-select>
</template>

<script setup lang="ts">
import { computed, ref, watch, type PropType } from 'vue'
// 显式引入，避免依赖宿主全局注册 Element Plus 组件
import { ElOption, ElSelect } from 'element-plus'
import {
	toOptionValue,
	isShiftDisabled,
	formatShiftTime,
	type ShiftValue,
	type ShiftOption,
	type DisabledShift
} from './utils'

defineOptions({ name: 'BaseShiftSelect', inheritAttrs: false })

const props = defineProps({
	/** v-model 绑定值：选中值（单选为班次 id，多选为 id 数组） */
	modelValue: {
		type: [String, Number, Array] as PropType<ShiftValue>,
		default: undefined
	},
	// 班次列表（含 id、scheduleName 与打卡时间字段）
	banciList: {
		type: Array as PropType<ShiftOption[]>,
		default: () => []
	},
	// 禁选班次：支持班次对象数组或 id 数组
	disabledList: {
		type: Array as PropType<DisabledShift[]>,
		default: () => []
	},
	// 占位提示
	placeholder: {
		type: String,
		default: '请选择班次'
	},
	// 是否多选
	multiple: {
		type: Boolean,
		default: false
	},
	// 是否禁用整个下拉
	disabled: {
		type: Boolean,
		default: false
	},
	// 是否可清空
	clearable: {
		type: Boolean,
		default: true
	},
	// 是否可按班次名称过滤
	filterable: {
		type: Boolean,
		default: true
	}
})

const emit = defineEmits<{
	'update:modelValue': [value: ShiftValue]
}>()

const selectedValue = ref<ShiftValue>(toOptionValue(props.modelValue, props.banciList, props.multiple))

/** 选项渲染数据：展示文案与打卡时间在此计算一次，模板直接读取，避免逐次渲染重复调用格式化函数 */
const optionList = computed(() =>
	props.banciList.map((item) => {
		const timeText = formatShiftTime(item)
		return {
			...item,
			timeText,
			label: timeText ? `${item.scheduleName}/${timeText}` : String(item.scheduleName ?? '')
		}
	})
)

// v-model 同步
watch(
	() => props.modelValue,
	(val) => {
		selectedValue.value = toOptionValue(val, props.banciList, props.multiple)
	}
)

// 选项晚于选中值到达时，重新归一以保证命中选项
watch(
	() => props.banciList,
	() => {
		selectedValue.value = toOptionValue(props.modelValue, props.banciList, props.multiple)
	}
)

/**
 * 内部选中值变化：按v-model 回写 input 与 update:modelValue
 * @param val el-select 抛出的新值
 */
function handleValueUpdate(val: ShiftValue): void {
	emit('update:modelValue', val)
}
</script>

<style lang="scss" scoped>
.shift-option {
	display: flex;
	align-items: center;
	justify-content: space-between;
	&__time {
		// 次要文字色跟随主题变量，避免硬编码灰值在暗色/自定义主题下不可读
		color: var(--el-text-color-secondary);
		font-size: 12px;
		margin-left: 12px;
	}
}
</style>
