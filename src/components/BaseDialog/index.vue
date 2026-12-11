<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 11:00:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 11:00:00
 * @FilePath     : /hr-base-components-vue3/src/components/BaseDialog/index.vue
 * @Description  : 通用弹窗（Vue3 script setup；自定义标题/底部插槽，内容区内置滚动容器）
 *
-->
<template>
	<el-dialog
		destroy-on-close
		class="BaseDialog"
		lock-scroll
		align-center
		append-to-body
		:model-value="modelValue"
		:fullscreen="fullscreen"
		:before-close="handleClose"
		:close-on-click-modal="false"
		:close-on-press-escape="false"
		v-bind="bindAttrs"
		@update:model-value="handleVisibleChange"
		@closed="emit('closed')"
	>
		<template #header>
			<div class="title">
				<slot name="title">
					{{ title }}
				</slot>
			</div>
		</template>
		<el-scrollbar :max-height="dialogHeight">
			<slot></slot>
		</el-scrollbar>
		<template
			v-if="hasFooter"
			#footer
		>
			<slot
				v-if="slots.footer"
				name="footer"
			></slot>
			<template v-else>
				<el-button
					v-if="showClose"
					@click="handleClose"
				>
					{{ closeText }}
				</el-button>
				<el-button
					v-if="showConfirm"
					type="primary"
					:loading="confirming"
					@click="handleConfirm"
				>
					{{ confirmText }}
				</el-button>
			</template>
		</template>
	</el-dialog>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useAttrs, useSlots, type PropType } from 'vue'
import { ElButton, ElDialog, ElScrollbar } from 'element-plus'

defineOptions({ name: 'BaseDialog', inheritAttrs: false })

const props = defineProps({
	/** 弹窗显隐（v-model） */
	modelValue: {
		type: Boolean,
		default: false
	},
	/** 标题文字（可用 title 插槽覆盖） */
	title: {
		type: String,
		default: '弹窗'
	},
	/** 是否全屏展示（透传给 el-dialog；默认不全屏） */
	fullscreen: {
		type: Boolean,
		default: false
	},
	/** 存量契约：当前不参与渲染，内容区高度按窗口高度自适应 */
	maxHeight: {
		type: [String, Number] as PropType<string | number>,
		default: '500px'
	},
	/** 是否展示默认「关闭」按钮 */
	showClose: {
		type: Boolean,
		default: true
	},
	/** 是否展示默认「确定」按钮 */
	showConfirm: {
		type: Boolean,
		default: true
	},
	/** 存量契约：当前不参与渲染，保留以兼容原使用方法 */
	showFullscreen: {
		type: Boolean,
		default: true
	},
	/** 默认关闭按钮文案 */
	closeText: {
		type: String,
		default: '关闭'
	},
	/** 默认确定按钮文案 */
	confirmText: {
		type: String,
		default: '确定'
	},
	/** 确定回调：入参为关闭函数，可自行控制关闭时机（如异步保存） */
	confirm: {
		type: Function as PropType<((done: () => void) => void | Promise<void>) | null>,
		default: null
	},
	/** 关闭回调：点击默认关闭按钮 / 右上角关闭时触发 */
	close: {
		type: Function as PropType<(() => void) | null>,
		default: null
	}
})

const emit = defineEmits<{
	'update:modelValue': [visible: boolean]
	/** 关闭动画结束（供命令式弹窗在退场后卸载实例） */
	closed: []
	confirm: []
	close: []
}>()

/** 内部声明但不再透传给 el-dialog 的键 */
const internalKeys = new Set<string>([
	'modelValue',
	'title',
	'maxHeight',
	'showClose',
	'showConfirm',
	'showFullscreen',
	'closeText',
	'confirmText',
	'confirm',
	'close',
	// 关闭流程由组件统一接管，禁止消费方透传覆盖
	'beforeClose',
	'onBeforeClose'
])

const attrs = useAttrs()
const slots = useSlots()

/** 是否渲染底部区域：自定义 footer 插槽或任一默认按钮存在（模板与高度计算共用同一条件） */
const hasFooter = computed(() => !!(slots.footer || props.showClose || props.showConfirm))

/** 透传给 el-dialog 的属性：排除组件自身 props（如 width 等原生属性照常透传） */
const bindAttrs = computed(() => {
	const result: Record<string, unknown> = {}
	Object.keys(attrs).forEach((key) => {
		if (!internalKeys.has(key)) result[key] = attrs[key]
	})
	return result
})

/** 窗口高度：挂载后监听 resize 重算，窗口尺寸变化时内容区高度同步更新 */
const windowHeight = ref(typeof document !== 'undefined' ? document.documentElement.offsetHeight : 0)

function updateWindowHeight(): void {
	windowHeight.value = document.documentElement.offsetHeight
}

/** 弹窗内容区最大高度：窗口高度减去头部与底部占位；无窗口环境（SSR）回落 auto，最小 200px */
const dialogHeight = computed(() => {
	if (!windowHeight.value) return 'auto'
	// 底栏占位条件与 #footer 的渲染条件保持一致，避免有底栏时内容区被压缩
	const height = windowHeight.value - 100 - 48 - (hasFooter.value ? 53 : 0)
	return `${Math.max(height, 200)}px`
})

/** 确定按钮处理中：防重复点击 */
const confirming = ref(false)

onMounted(() => {
	updateWindowHeight()
	window.addEventListener('resize', updateWindowHeight)
})

onBeforeUnmount(() => {
	window.removeEventListener('resize', updateWindowHeight)
})

/** 确认：交给调用方回调控制关闭；回调异常时保留弹窗并记录，避免误关与未处理拒绝 */
async function handleConfirm(): Promise<void> {
	// 处理中忽略重复点击：避免异步回调被并发触发（按钮同时展示 loading）
	if (confirming.value) return
	confirming.value = true
	try {
		await props.confirm?.(handleClose)
		emit('confirm')
	} catch (error) {
		console.error('[BaseDialog] confirm 回调执行失败', error)
	} finally {
		confirming.value = false
	}
}

/** 关闭：回写 v-model 并触发 close 回调 */
function handleClose(): void {
	emit('update:modelValue', false)
	props.close?.()
	emit('close')
}

/** el-dialog 自身抛出的显隐变化同步给父级；与当前值一致时不再重复抛出 */
function handleVisibleChange(visible: boolean): void {
	if (visible === props.modelValue) return
	emit('update:modelValue', visible)
}

defineExpose({ dialogHeight })
</script>

<style lang="scss">
/* 使用双类名提高特异性，避免依赖样式引入顺序覆盖 el-dialog 默认 padding */
.el-dialog.BaseDialog {
	padding: 0;
	.el-dialog__header {
		background-color: var(--el-color-primary);
		text-align: left;
		/* 标题区改为 flex 布局，标题才能撑满剩余宽度并正确省略 */
		display: flex;
		align-items: center;
		/* 右侧留出 48px 关闭按钮区域，避免长标题被遮挡 */
		padding: 8px 48px 8px 10px;
		line-height: 24px;
		.title {
			flex: 1;
			min-width: 0;
			/* 主色标题栏上的白字（跟随主题白色令牌） */
			color: var(--el-color-white);
			font-weight: bold;
		}
	}
	/* 主色标题栏上关闭按钮使用白色，悬停/聚焦保持可见 */
	.el-dialog__headerbtn {
		.el-dialog__close,
		&:hover .el-dialog__close,
		&:focus .el-dialog__close {
			color: var(--el-color-white);
		}
	}
	.el-dialog__body {
		padding: 20px;
	}
	.el-dialog__footer {
		padding: 10px 20px;
		display: flex;
		align-items: center;
		justify-content: center;
	}
}
</style>
