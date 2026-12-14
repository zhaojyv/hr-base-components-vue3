<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 08:45:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 08:45:00
 * @FilePath     : /hr-base-components-vue3/src/components/BaseStatPanel/index.vue
 * @Description  : 通用统计面板（Vue3 script setup）
 *                 适用于「汇总接口 + 顶部统计面板」模式（如各模块 queryTotal 汇总统计）
 *                 将统计接口请求、请求竞态防护、数值格式化与展示统一收敛于组件内
 *                 使用方传入接口函数（api）、查询参数（params）与统计项定义（items），
 *                 并在查询 / 重置 / 下钻等时机通过 ref.refresh() 刷新
-->
<template>
	<div class="stat-panel">
		<!-- ElStatistic 的 value 仅声明 number|Dayjs；数值经 fmtStatValue 格式化（整数原样、小数两位、空值 "-"）后，
		     通过官方 formatter 输出展示 -->
		<ElStatistic
			v-for="(s, index) in displayItems"
			:key="`${s.field}-${index}`"
			:value="0"
			:formatter="getStatFormatter(index)"
			:value-style="s.valueStyle"
			:style="{ textAlign }"
		>
			<template #title>
				<span :style="s.titleStyle">{{ s.title }}</span>
			</template>
			<template
				v-if="s.suffix"
				#suffix
			>
				<span :style="s.valueStyle">{{ s.suffix }}</span>
			</template>
		</ElStatistic>
	</div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, type CSSProperties, type PropType } from 'vue'
import { ElMessage, ElStatistic } from 'element-plus'
import { isResSuccess } from '../../utils'

defineOptions({ name: 'BaseStatPanel' })

/** 颜色解析上下文：取原始值、统计项定义与当前统计数据 */
interface StatColorContext {
	/** 该统计项的原始值（未格式化） */
	value: unknown
	/** 统计项定义 */
	item: StatPanelItem
	/** 当前统计接口返回数据 */
	data: Record<string, unknown>
}

/** 颜色配置：直接传颜色字符串，或按上下文返回颜色字符串的函数 */
type StatColor = string | ((context: StatColorContext) => string)

/** 统计项定义 */
interface StatPanelItem {
	/** 展示名称 */
	title: string
	/** 取数字段（对齐接口返回数据字段） */
	field: string
	/** 数值后缀（如 %）；数值为空时不展示 */
	suffix?: string
	/** 是否按异常（红色）样式展示 */
	danger?: boolean
	/** 数字颜色（优先于组件级 valueColor / color） */
	valueColor?: StatColor
	/** 文字（标题）颜色（优先于组件级 titleColor / color） */
	titleColor?: StatColor
}

/** 统计接口返回结构 */
interface StatPanelResponse {
	status?: number
	message?: string
	data?: Record<string, unknown>
}

/** 展示项（已格式化） */
interface StatPanelDisplayItem {
	/** 取数字段（与 item 下标共同组成渲染 key，避免同 field 的统计项冲突） */
	field: string
	title: string
	suffix?: string
	value: string | number
	valueStyle: CSSProperties
	titleStyle?: CSSProperties
}

const props = defineProps({
	/** 统计接口函数（返回 { status, data } 约定结构） */
	api: {
		type: Function as PropType<(params: Record<string, unknown>) => Promise<StatPanelResponse>>,
		required: true
	},
	/** 查询参数（与列表查询同源） */
	params: {
		type: Object as PropType<Record<string, unknown>>,
		default: () => ({})
	},
	/** 统计项定义 */
	items: {
		type: Array as PropType<StatPanelItem[]>,
		default: () => []
	},
	/** 统计文案（标题与数值）水平对齐方式 */
	textAlign: {
		type: String as PropType<'left' | 'center' | 'right'>,
		default: 'center',
		validator: (value: string) => ['left', 'center', 'right'].includes(value)
	},
	/** 统一颜色：同时作为数字与文字颜色的兜底（可被 valueColor / titleColor 及单项配置覆盖） */
	color: {
		type: [String, Function] as PropType<StatColor>,
		default: undefined
	},
	/** 全局数字颜色：作用于所有统计项，优先于 color */
	valueColor: {
		type: [String, Function] as PropType<StatColor>,
		default: undefined
	},
	/** 全局文字（标题）颜色：作用于所有统计项，优先于 color */
	titleColor: {
		type: [String, Function] as PropType<StatColor>,
		default: undefined
	}
})

/** 正常/异常数值样式（颜色跟随 Element Plus 主题变量，避免硬编码色值与深色主题冲突） */
const normalStyle: CSSProperties = { color: 'var(--el-text-color-primary)', fontWeight: 700 }
const dangerStyle: CSSProperties = { color: 'var(--el-color-danger)', fontWeight: 700 }

/** 解析颜色配置：函数异常时回退空串（由调用链继续取下一优先级），不中断渲染 */
function resolveColor(config: StatColor | undefined, context: StatColorContext): string {
	if (!config) return ''
	if (typeof config === 'function') {
		try {
			return config(context) || ''
		} catch (error) {
			console.error('[BaseStatPanel] 颜色函数执行失败', error)
			return ''
		}
	}
	return config
}

/** 统计接口返回数据 */
const statsData = ref<Record<string, unknown>>({})
/** 请求序号：丢弃过期响应，避免旧参数结果覆盖新查询 */
let statsRequestId = 0

/**
 * 统计值展示格式化：小数保留两位，整数原样展示，空值显示 "-"
 * @param val 接口返回的原始值
 */
function fmtStatValue(val: unknown): string | number {
	if (val === null || val === undefined) return '-'
	if (typeof val === 'number' && Number.isFinite(val)) {
		return Number.isInteger(val) ? val : val.toFixed(2)
	}
	return typeof val === 'string' || typeof val === 'number' ? val : String(val)
}

/** 展示项：按 field 从接口数据取值并格式化；颜色按「单项 > 组件级同类 > 统一 color > 默认」解析 */
const displayItems = computed<StatPanelDisplayItem[]>(() =>
	props.items.map((item) => {
		const raw = statsData.value[item.field]
		const isEmpty = raw === null || raw === undefined || raw === ''
		const context: StatColorContext = { value: raw, item, data: statsData.value }
		const valueColor =
			resolveColor(item.valueColor, context) ||
			resolveColor(props.valueColor, context) ||
			resolveColor(props.color, context) ||
			(item.danger ? dangerStyle.color : normalStyle.color)
		const titleColor =
			resolveColor(item.titleColor, context) ||
			resolveColor(props.titleColor, context) ||
			resolveColor(props.color, context)
		return {
			field: item.field,
			title: item.title,
			suffix: isEmpty ? undefined : item.suffix,
			value: fmtStatValue(raw),
			valueStyle: { color: valueColor, fontWeight: 700 },
			titleStyle: titleColor ? { color: titleColor } : undefined
		}
	})
)

/** 刷新统计数据：使用方在查询/重置/下钻等时机调用；requestId 防护过期请求覆盖 */
async function refresh(): Promise<void> {
	const requestId = ++statsRequestId
	try {
		const res = await props.api(props.params)
		if (requestId !== statsRequestId) return
		// 全仓统一成功口径：status === 0（见 src/utils isResSuccess）
		if (isResSuccess(res)) {
			statsData.value = res.data || {}
		} else {
			ElMessage.error(res.message || '统计数据加载失败')
		}
	} catch (error) {
		if (requestId !== statsRequestId) return
		ElMessage.error((error as { message?: string })?.message || '统计数据加载失败')
	}
}

onBeforeUnmount(() => {
	// 卸载后使在途统计请求失效，避免响应回来继续改状态/弹提示
	statsRequestId++
})

/**
 * formatter 工厂：按统计项下标只创建一次，模板中不再内联新建函数
 * ElStatistic 内部以 formatter 参与 displayValue 计算属性，函数内部读取 displayItems 时
 * 会建立响应式依赖，数值变化仍能正常刷新；统计项数量变化时按下标复用即可
 */
const statFormatterCache = new Map<number, (value: number) => string | number>()

function getStatFormatter(index: number): (value: number) => string | number {
	let formatter = statFormatterCache.get(index)
	if (!formatter) {
		formatter = () => displayItems.value[index]?.value ?? '-'
		statFormatterCache.set(index, formatter)
	}
	return formatter
}

defineExpose({ refresh })
</script>

<style scoped lang="scss">
/* 统计面板：白底卡片 + 统计项整行均分；窄屏按 120px 基准折行，行内继续均分 */
.stat-panel {
	display: flex;
	flex-wrap: wrap;
	gap: 24px;
	align-items: flex-end;
	padding: 16px;
	background-color: var(--el-bg-color);
	border-radius: 4px;

	:deep(.el-statistic) {
		flex: 1 1 120px;
		min-width: 0;
	}
}
</style>
