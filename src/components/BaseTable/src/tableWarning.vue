<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 09:00:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 10:00:00
 * @FilePath     : /work-attendance-web/src/components/BaseTable/src/tableWarning.vue
 * @Description  : 表格预警单元格（单元格值 + 预警图标提示，文案由 ColumnRender 按列配置解析）
 *
-->
<template>
	<span class="warnBox">
		<span class="warnText">{{ displayText }}</span>
		<el-tooltip
			effect="dark"
			:content="tooltipContent"
			placement="top"
		>
			<el-icon class="warnIcon"><WarnTriangleFilled /></el-icon>
		</el-tooltip>
	</span>
</template>

<script setup lang="ts">
import { computed, type PropType } from 'vue'
import { WarnTriangleFilled } from '@element-plus/icons-vue'

defineOptions({ name: 'BaseTableWarning' })

const props = defineProps({
	/** 预警文案列表 */
	messages: {
		type: Array as PropType<string[]>,
		default: () => []
	},
	/** 单元格原始值：类型不定（数字 / 日期等），统一按文本展示 */
	text: {
		type: null,
		default: ''
	},
	/** 单元格空值占位文案 */
	emptyText: {
		type: String,
		default: '-'
	}
})

/** 空值判定与 ColumnRender 保持一致：null / undefined / 空串统一展示占位文案 */
const displayText = computed(() => {
	const value = props.text
	return value === null || value === undefined || value === '' ? props.emptyText : value
})

/** 多条预警合并为一条提示，避免 tooltip 内换行样式依赖 */
const tooltipContent = computed(() => props.messages.join('；'))
</script>

<style scoped lang="scss">
.warnBox {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	.warnText {
		display: inline-block;
		margin-right: 5px;
	}
	.warnIcon {
		font-size: 18px;
		color: var(--el-color-warning);
	}
}
</style>
