<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 14:00:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 14:00:00
 * @FilePath     : /hr-base-components-vue3/src/components/BaseBatchImport/components/ImportResult.vue
 * @Description  : 导入结果弹框（成功/失败统计 + 全量逐行明细）
 *
-->
<template>
	<el-dialog
		v-model="visible"
		title="导入结果"
		width="780px"
		append-to-body
		:close-on-click-modal="false"
	>
		<div
			v-if="data"
			class="ImportResult"
		>
			<div class="resultSummary">
				<div class="summaryItem">
					<span class="label">总条数</span>
					<span class="value">{{ totalCount }}</span>
				</div>
				<div class="summaryItem success">
					<span class="label">成功条数</span>
					<span class="value">{{ successCount }}</span>
				</div>
				<div class="summaryItem fail">
					<span class="label">失败条数</span>
					<span class="value">{{ failCount }}</span>
				</div>
			</div>
			<div
				v-if="detailRows.length"
				class="resultTable"
			>
				<div class="tableTitle">导入结果详情：</div>
				<el-table
					:data="detailRows"
					border
					max-height="360"
					style="width: 100%"
				>
					<el-table-column
						prop="rowNum"
						label="行号"
						width="80"
						align="center"
					/>
					<el-table-column
						prop="importContent"
						label="导入内容"
						min-width="180"
						show-overflow-tooltip
					/>
					<el-table-column
						prop="success"
						label="是否成功"
						min-width="100"
						align="center"
					>
						<template #default="scope">
							<span :class="scope.row.success === true ? 'resultSuccess' : 'resultFail'">
								{{ scope.row.success === true ? '成功' : '失败' }}
							</span>
						</template>
					</el-table-column>
					<el-table-column
						prop="failReason"
						label="失败原因"
						min-width="240"
						show-overflow-tooltip
					/>
				</el-table>
			</div>
		</div>
	</el-dialog>
</template>

<script setup lang="ts">
import { computed, type PropType } from 'vue'
import { ElDialog, ElTable, ElTableColumn } from 'element-plus'
import type { ImportDetailItem, ImportResultData } from '../utils'

defineOptions({ name: 'ImportResult' })

const props = defineProps({
	/** 弹框显隐（v-model） */
	modelValue: {
		type: Boolean,
		default: false
	},
	/** 导入接口返回的统计结果（含逐行明细） */
	data: {
		type: Object as PropType<ImportResultData | null>,
		default: null
	}
})

const emit = defineEmits<{
	'update:modelValue': [visible: boolean]
}>()

const visible = computed<boolean>({
	get: () => props.modelValue,
	set: (val) => emit('update:modelValue', val)
})

/** 明细行：成功行与失败行全量展示 */
const detailRows = computed<ImportDetailItem[]>(() => {
	const list = props.data && props.data.detailList
	return Array.isArray(list) ? list.filter((item) => !!item) : []
})

/** 接口未返回统计值时，按明细行兜底 */
function toCount(value?: number): number {
	return typeof value === 'number' && Number.isFinite(value) ? value : NaN
}

const successRows = computed(() => detailRows.value.filter((item) => item.success === true).length)
const failRows = computed(() => detailRows.value.filter((item) => item.success === false).length)

const totalCount = computed(() => {
	const value = toCount(props.data && props.data.totalCount)
	return Number.isNaN(value) ? detailRows.value.length : value
})

const successCount = computed(() => {
	const value = toCount(props.data && props.data.successCount)
	return Number.isNaN(value) ? successRows.value : value
})

const failCount = computed(() => {
	const value = toCount(props.data && props.data.failCount)
	return Number.isNaN(value) ? failRows.value : value
})
</script>

<style scoped lang="scss">
.ImportResult {
	.resultSummary {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 12px 16px;
		background-color: var(--el-fill-color-light);
		border-radius: 4px;
		margin-bottom: 16px;

		.summaryItem {
			flex: 1;
			display: flex;
			flex-direction: column;
			align-items: center;
			gap: 4px;

			.label {
				font-size: 13px;
				color: var(--el-text-color-secondary);
			}

			.value {
				font-size: 20px;
				font-weight: 600;
				color: var(--el-text-color-primary);
				line-height: 1.2;
			}

			&.success .value {
				color: var(--el-color-success);
			}

			&.fail .value {
				color: var(--el-color-danger);
			}
		}
	}

	.resultTable {
		.tableTitle {
			font-size: 14px;
			color: var(--el-text-color-regular);
			line-height: 18px;
			font-weight: 600;
			margin-bottom: 12px;
			padding-left: 12px;
			position: relative;

			&::before {
				content: '';
				display: block;
				width: 3px;
				height: 16px;
				/* 标题前的强调色跟随主题主色 */
				background-color: var(--el-color-primary);
				position: absolute;
				left: 0;
				top: 2px;
				border-radius: 2px;
			}
		}
	}

	.resultSuccess {
		color: var(--el-color-success);
	}

	.resultFail {
		color: var(--el-color-danger);
	}
}
</style>
