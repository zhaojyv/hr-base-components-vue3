<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-03-04 18:02:13
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-04 09:38:00
 * @FilePath     : /work-attendance-web/src/components/BaseSteps/index.vue
 * @Description  : BaseSteps - 步骤条组件（Vue3 script setup；index 变化时同步高亮步骤）
-->

<template>
	<div class="BaseSteps">
		<div class="step">
			<div
				class="step-item"
				v-for="(item, index) in list"
				:key="index"
				:class="{ active: index + 1 <= step, lineActive: index + 1 < step }"
			>
				<div class="step-icon">
					{{ index + 1 }}
				</div>
				<div class="step-title">{{ item.title }}</div>
				<div
					v-if="item.desc"
					class="step-desc"
				>
					{{ item.desc }}
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { computed, type PropType } from 'vue'

defineOptions({ name: 'BaseSteps' })

/** 步骤项（title 为步骤标题，其余字段原样透传） */
interface BaseStepItem {
	/** 步骤标题 */
	title?: string
	/** 步骤描述（可选，展示在标题下方） */
	desc?: string
	[key: string]: unknown
}

const props = defineProps({
	/** 当前步骤（从 1 开始） */
	index: {
		type: Number,
		default: 1
	},
	/** 步骤列表 */
	list: {
		type: Array as PropType<BaseStepItem[]>,
		default: () => []
	}
})

/**
 * 内部步骤值：直接由 props.index 推导并钳制到 [0, list.length]
 * - index < 1：无高亮
 * - index > list.length：全部高亮
 */
const step = computed(() => Math.min(Math.max(props.index, 0), props.list.length))
</script>

<style scoped lang="scss">
.BaseSteps {
	padding: 0 15px;
	.step {
		display: flex;
		align-items: center;
		justify-content: space-between;
		overflow: hidden;
		.step-item {
			position: relative;
			background-color: var(--el-bg-color);
			&::after {
				content: '';
				position: absolute;
				top: 10px;
				left: 100%;
				width: 1000000px;
				height: 2px;
				background-color: var(--el-text-color-disabled);
				transform: translateY(-50%);
			}
			.step-icon {
				text-align: center;
				font-size: 20px;
				font-weight: 700;
				font-style: italic;
				margin-bottom: 10px;
				line-height: 20px;
				color: var(--el-text-color-disabled);
			}
			.step-title {
				text-align: center;
			}
			.step-desc {
				margin-top: 2px;
				font-size: 10px;
				color: var(--el-text-color-secondary);
				text-align: center;
			}
			&:last-child {
				&::after {
					content: '';
					height: 0;
				}
			}
		}
		.active {
			.step-icon {
				color: var(--el-color-primary);
			}
			.step-title {
				color: var(--el-color-primary);
			}
		}
		.lineActive {
			&::after {
				content: '';
				position: absolute;
				top: 10px;
				left: 100%;
				width: 1000000px;
				height: 2px;
				background-color: var(--el-color-primary);
				transform: translateY(-50%);
			}
		}
	}
}
</style>
