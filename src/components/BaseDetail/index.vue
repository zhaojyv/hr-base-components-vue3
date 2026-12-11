<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 08:45:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 14:00:00
 * @FilePath     : /hr-base-components-vue3/src/components/BaseDetail/index.vue
 * @Description  : 详情描述列表（Vue3 script setup；由 schema 驱动 label/取值，支持同名插槽自定义渲染）
 *
-->
<template>
	<el-descriptions
		v-if="visibleList.length"
		:column="props.column"
		label-width="100px"
		border
		v-bind="attrs"
	>
		<el-descriptions-item
			v-for="(item, index) in visibleList"
			:key="index"
			:label="item.label"
			v-bind="item.props || {}"
		>
			<slot
				v-if="slots[item.prop]"
				:name="item.prop"
				:form="props.form"
			/>
			<template v-else>{{ props.form[item.prop] || '-' }}</template>
		</el-descriptions-item>
	</el-descriptions>
	<BaseEmpty v-else />
</template>

<script setup lang="ts">
import { computed, ref, useAttrs, useSlots, watch, type PropType } from 'vue'
import { ElDescriptions, ElDescriptionsItem } from 'element-plus'
import BaseEmpty from '../BaseEmpty/index.vue'

defineOptions({ name: 'BaseDetail', inheritAttrs: false })

/** 详情字段定义 */
interface DetailSchemaItem {
	/** 取值字段（同时作为插槽名） */
	prop: string
	/** 标签文字 */
	label?: string
	/** 是否隐藏该字段 */
	hidden?: boolean
	/** 透传给 el-descriptions-item 的属性（如 span、width） */
	props?: Record<string, unknown>
}

const props = defineProps({
	/** 字段定义列表 */
	schema: {
		type: Array as PropType<DetailSchemaItem[]>,
		default: () => []
	},
	/** 详情数据 */
	form: {
		type: Object as PropType<Record<string, unknown>>,
		default: () => ({})
	},
	/** 每行列数 */
	column: {
		type: Number,
		default: 3
	}
})

const attrs = useAttrs()
const slots = useSlots()

/** 渲染用字段副本：与外部 schema 解耦，避免父级直接修改数组时展示错乱 */
const list = ref<DetailSchemaItem[]>([])

/** 可见字段：字段全部 hidden 时展示空态，而不是渲染空的描述列表 */
const visibleList = computed(() => list.value.filter((item) => !item.hidden))

watch(
	() => props.schema,
	(newVal) => {
		list.value = (newVal || []).map((item) => ({ ...item }))
	},
	{
		deep: true,
		immediate: true
	}
)
</script>
