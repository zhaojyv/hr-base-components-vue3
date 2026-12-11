<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 08:45:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 14:00:00
 * @FilePath     : /hr-base-components-vue3/src/components/BaseBack/index.vue
 * @Description  : 返回按钮（Vue3 script setup，基于 vue-router 路由历史前进/后退）
 *
-->
<template>
	<el-button
		:disabled="historyUnavailable"
		:title="historyUnavailable ? HISTORY_UNAVAILABLE_TIP : undefined"
		@click="handleBack"
	>
		{{ props.text }}
	</el-button>
</template>

<script setup lang="ts">
import { computed, onActivated, onMounted, ref, type PropType } from 'vue'
import { ElButton } from 'element-plus'
import { useRouter } from 'vue-router'

defineOptions({ name: 'BaseBack' })

/** 无可用历史时的按钮提示（禁用态下不可点击，仅作悬停说明） */
const HISTORY_UNAVAILABLE_TIP = '没有可返回的页面历史'

const props = defineProps({
	/** 按钮文字 */
	text: {
		type: String,
		default: '返回'
	},
	/** 路由历史步数：负数后退，正数前进（未传 to 时生效） */
	delta: {
		type: Number,
		default: -1
	},
	/** 指定返回目标：路由地址字符串或路由对象；传入后忽略 delta，改用 push / replace 跳转 */
	to: {
		type: [String, Object] as PropType<string | Record<string, unknown>>,
		default: undefined
	},
	/** 指定目标时是否使用 replace 跳转（不新增历史记录）；未传 to 时无效 */
	replace: {
		type: Boolean,
		default: false
	}
})

const router = useRouter()

/** 浏览器历史条数快照：挂载时读取（非响应式数据，仅用于首屏禁用判定） */
const historyLength = ref(0)

/** 采样浏览器历史条数：keep-alive 复用时需重新读取，避免禁用态过期 */
function sampleHistoryLength(): void {
	historyLength.value = typeof window === 'undefined' ? 0 : window.history.length
}

onMounted(sampleHistoryLength)
onActivated(sampleHistoryLength)

/**
 * 是否无可用历史：未指定 to 且历史条数不足（当前页是首个页面）时禁用按钮
 * 不猜测跳转目标，避免把用户带到非预期页面
 */
const historyUnavailable = computed(() => !props.to && historyLength.value <= 1)

/** 优先跳转指定页面（replace 不新增历史记录）；未指定时按 delta 操作路由历史 */
const handleBack = (): void => {
	if (!router) {
		console.warn('[hr-base-components-vue3] BaseBack: 未找到 vue-router 实例，无法跳转')
		return
	}
	if (props.to) {
		if (props.replace) {
			router.replace(props.to)
		} else {
			router.push(props.to)
		}
		return
	}
	if (historyUnavailable.value) {
		console.warn(`[hr-base-components-vue3] BaseBack: ${HISTORY_UNAVAILABLE_TIP}，请传入 to 指定返回目标`)
		return
	}
	router.go(props.delta)
}
</script>
