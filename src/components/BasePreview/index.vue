<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-25 09:00:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-30 16:00:00
 * @FilePath     : /hr-base-components-vue3/src/components/BasePreview/index.vue
 * @Description  : 文件内嵌预览组件（ref 暴露 open / close，预览内容直接渲染在当前 DOM 位置；内置全屏查看与缩放入口）
 *
-->
<template>
	<div
		class="BasePreview"
		:style="containerStyle"
	>
		<component
			:is="previewComponent"
			v-if="previewComponent"
			:key="previewKey"
			:url="previewUrl"
			:name="previewName"
		/>
		<button
			v-if="props.fullscreen && previewComponent"
			type="button"
			class="BasePreview__fullscreen"
			aria-label="全屏查看"
			title="全屏查看"
			@click="openFullscreen"
		>
			<el-icon><FullScreen /></el-icon>
		</button>

		<el-dialog
			v-model="fullscreenVisible"
			class="BasePreview-fullscreen"
			fullscreen
			append-to-body
			destroy-on-close
			:show-close="false"
			@opened="handleFullscreenOpened"
			@closed="handleFullscreenClosed"
		>
			<template #header>
				<div class="BasePreview-fullscreen__header">
					<div class="BasePreview-fullscreen__heading">
						<span class="BasePreview-fullscreen__title">{{ props.fullscreenTitle }}</span>
						<span
							v-if="previewName"
							class="BasePreview-fullscreen__name"
							:title="previewName"
						>
							{{ previewName }}
						</span>
					</div>
					<div class="BasePreview-fullscreen__actions">
						<el-button
							:icon="ZoomOut"
							circle
							size="small"
							:disabled="zoom <= MIN_ZOOM"
							aria-label="缩小"
							title="缩小"
							@click="changeZoom(-ZOOM_STEP)"
						/>
						<span class="BasePreview-fullscreen__zoom">{{ zoomPercent }}%</span>
						<el-button
							:icon="ZoomIn"
							circle
							size="small"
							:disabled="zoom >= MAX_ZOOM"
							aria-label="放大"
							title="放大"
							@click="changeZoom(ZOOM_STEP)"
						/>
						<el-button
							size="small"
							@click="resetZoom"
						>
							重置
						</el-button>
						<el-button
							type="primary"
							size="small"
							@click="fullscreenVisible = false"
						>
							关闭
						</el-button>
					</div>
				</div>
			</template>
			<div
				ref="viewportRef"
				class="BasePreview-fullscreen__viewport"
				@wheel="handleWheel"
			>
				<div
					class="BasePreview-fullscreen__stage"
					:style="zoomStageStyle"
				>
					<div
						class="BasePreview-fullscreen__content"
						:style="zoomContentStyle"
					>
						<component
							:is="fullscreenComponent"
							v-if="fullscreenComponent"
							:key="fullscreenKey"
							:url="fullscreenUrl"
							:name="fullscreenName"
						/>
					</div>
				</div>
			</div>
		</el-dialog>
	</div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, type Component } from 'vue'
import { ElButton, ElDialog, ElIcon, ElMessage } from 'element-plus'
import { FullScreen, ZoomIn, ZoomOut } from '@element-plus/icons-vue'
import { clearXlsCache } from './components/xls-style'
import { confirmDownload, isClient, resolvePreview } from './utils'
import type { PreviewOptions } from './types'

defineOptions({ name: 'BasePreview' })

const props = withDefaults(
	defineProps<{
		/** 预览容器宽度（任意 CSS 宽度值） */
		width?: string
		/** 预览容器高度（任意 CSS 高度值） */
		height?: string
		/** 是否提供全屏查看与缩放入口 */
		fullscreen?: boolean
		/** 全屏预览标题 */
		fullscreenTitle?: string
	}>(),
	{
		width: '100%',
		height: '100%',
		fullscreen: true,
		fullscreenTitle: '文件预览'
	}
)

/** 容器尺寸：默认撑满父容器（100%），宿主可通过 props 指定 */
const containerStyle = computed<Record<string, string>>(() => ({
	width: props.width,
	height: props.height
}))

const emit = defineEmits<{
	/** 预览内容被 close() 清理后触发 */
	closed: []
}>()

const previewComponent = shallowRef<Component | null>(null)
const previewUrl = ref('')
const previewName = ref('')
const previewKey = ref(0)
/** 预览序号：打开 / 关闭 / 卸载都会递增，旧加载任务按序号丢弃 */
let previewSeq = 0
/** 最近一次成功加载的预览组件模块（全屏实例复用同一模块，不重复动态加载） */
const loadedComponent = shallowRef<Component | null>(null)

/** 全屏预览缩放范围与步长 */
const MIN_ZOOM = 0.5
const MAX_ZOOM = 3
const ZOOM_STEP = 0.1

/** 全屏弹窗状态 */
const fullscreenVisible = ref(false)
const fullscreenComponent = shallowRef<Component | null>(null)
const fullscreenUrl = ref('')
const fullscreenName = ref('')
const fullscreenKey = ref(0)
const zoom = ref(1)
/** 全屏预览视口（滚轮缩放锚点与滚动补偿用） */
const viewportRef = ref<HTMLElement | null>(null)

/** 缩放百分比展示值 */
const zoomPercent = computed(() => Math.round(zoom.value * 100))
/** 缩放占位层尺寸：随缩放比例放大，撑开滚动区域 */
const zoomStageStyle = computed(() => ({
	width: `${zoom.value * 100}%`,
	height: `${zoom.value * 100}%`
}))
/** 缩放内容层：布局尺寸保持视口大小，通过 transform 缩放，避免预览内容重新排版 */
const zoomContentStyle = computed(() => ({
	width: `${100 / zoom.value}%`,
	height: `${100 / zoom.value}%`,
	transform: `scale(${zoom.value})`
}))

/** 清理内嵌预览（previewComponent 置空后子组件随之卸载并释放资源） */
function clearPreview(): void {
	previewComponent.value = null
	previewUrl.value = ''
	previewName.value = ''
	loadedComponent.value = null
	clearXlsCache()
}

/** 清理全屏预览（弹窗关闭或内嵌预览被清理时同步复位） */
function clearFullscreen(): void {
	fullscreenVisible.value = false
	fullscreenComponent.value = null
	fullscreenUrl.value = ''
	fullscreenName.value = ''
	zoom.value = 1
}

/**
 * 在当前 DOM 位置打开内嵌预览（参数与行为同命令式 createPreview）
 * @param options 预览参数
 * @returns 预览内容成功挂载或新窗口已打开返回 true；校验失败、加载失败或不支持的类型返回 false
 */
async function open(options: PreviewOptions): Promise<boolean> {
	if (!isClient) return false
	const action = resolvePreview(options)
	if (action.kind === 'invalid') {
		ElMessage.warning(action.message)
		return false
	}
	if (action.kind === 'window') {
		// noopener/noreferrer：新窗口无法通过 window.opener 反向控制当前页面
		window.open(action.url, '_blank', 'noopener,noreferrer')
		return true
	}
	if (action.kind === 'unsupported') {
		confirmDownload(action.url)
		return false
	}
	const seq = ++previewSeq
	clearPreview()
	clearFullscreen()
	let component: Component
	try {
		const module = await action.loader()
		component = module.default
	} catch (error) {
		if (seq !== previewSeq) return false
		// 动态加载失败通常是宿主未安装对应预览依赖，需显式提示而非静默失败
		console.error('[BasePreview] 预览组件加载失败', error)
		ElMessage.error('预览组件加载失败，请确认已安装对应的预览依赖')
		return false
	}
	if (seq !== previewSeq) return false
	previewUrl.value = action.options.fileUrl
	previewName.value = action.options.fileName
	previewComponent.value = component
	loadedComponent.value = component
	previewKey.value += 1
	return true
}

/** 关闭当前预览：清空内容并释放子组件资源；加载中则取消加载 */
function close(): void {
	previewSeq += 1
	const hadPreview = !!previewComponent.value
	clearPreview()
	clearFullscreen()
	if (hadPreview) emit('closed')
}

/** 打开全屏查看：复位缩放并展开全屏弹窗 */
function openFullscreen(): void {
	if (!loadedComponent.value) return
	zoom.value = 1
	fullscreenVisible.value = true
}

/** 全屏弹窗展开后挂载预览内容（复用内嵌预览已加载的组件模块，子组件挂载后自行初始化渲染） */
async function handleFullscreenOpened(): Promise<void> {
	const component = loadedComponent.value
	if (!component) {
		fullscreenVisible.value = false
		return
	}
	await nextTick()
	fullscreenUrl.value = previewUrl.value
	fullscreenName.value = previewName.value
	fullscreenComponent.value = component
	fullscreenKey.value += 1
}

/** 全屏弹窗关闭后清理全屏实例并复位缩放 */
function handleFullscreenClosed(): void {
	fullscreenComponent.value = null
	fullscreenUrl.value = ''
	fullscreenName.value = ''
	zoom.value = 1
}

/** 调整缩放比例（限制在 MIN_ZOOM ~ MAX_ZOOM） */
function changeZoom(delta: number): void {
	const next = Math.round((zoom.value + delta) * 100) / 100
	zoom.value = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, next))
}

/** 重置缩放比例 */
function resetZoom(): void {
	zoom.value = 1
}

/**
 * Ctrl/Cmd + 滚轮缩放：以光标位置为锚点，缩放后补偿滚动位置保持内容不动；
 * 普通滚轮不拦截，保持视口内滚动表格的行为
 * @param event 滚轮事件
 */
function handleWheel(event: WheelEvent): void {
	if (!event.ctrlKey && !event.metaKey) return
	event.preventDefault()
	const delta = event.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP
	const el = viewportRef.value
	const prev = zoom.value
	const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round((prev + delta) * 100) / 100))
	if (next === prev) return
	if (!el) {
		zoom.value = next
		return
	}
	const rect = el.getBoundingClientRect()
	const x = event.clientX - rect.left
	const y = event.clientY - rect.top
	const factor = next / prev
	zoom.value = next
	// 占位层尺寸随缩放更新后再补偿滚动位置，保证光标下的内容不漂移
	nextTick(() => {
		el.scrollLeft = el.scrollLeft * factor + x * (factor - 1)
		el.scrollTop = el.scrollTop * factor + y * (factor - 1)
	})
}

onBeforeUnmount(() => {
	previewSeq += 1
	clearPreview()
	clearFullscreen()
})

defineExpose({ open, close })
</script>

<style scoped lang="scss">
.BasePreview {
	position: relative;
	display: flex;
	flex-direction: column;
}
.BasePreview__fullscreen {
	position: absolute;
	top: 8px;
	right: 8px;
	/* 高于表格渲染器选区层（x-spreadsheet-overlayer 的 z-index 为 10），否则点击会穿透到表格 */
	z-index: 20;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	width: 28px;
	height: 28px;
	padding: 0;
	border: 1px solid var(--el-border-color);
	border-radius: 4px;
	background: var(--el-bg-color);
	color: var(--el-text-color-secondary);
	cursor: pointer;
	&:hover {
		color: var(--el-color-primary);
		border-color: var(--el-color-primary);
	}
}
:global(.el-dialog.is-fullscreen.BasePreview-fullscreen) {
	display: flex;
	flex-direction: column;
	padding: 0;
	overflow: hidden;
}
:global(.BasePreview-fullscreen .el-dialog__header) {
	flex-shrink: 0;
	padding: 0;
	margin: 0;
}
:global(.BasePreview-fullscreen .el-dialog__body) {
	flex: 1;
	display: flex;
	flex-direction: column;
	min-height: 0;
	padding: 0;
	overflow: hidden;
}
.BasePreview-fullscreen__header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 12px;
	padding: 12px 16px;
	background: linear-gradient(90deg, var(--el-color-primary), var(--el-color-primary-dark-2));
}
.BasePreview-fullscreen__heading {
	display: flex;
	align-items: baseline;
	gap: 12px;
	min-width: 0;
}
.BasePreview-fullscreen__title {
	font-size: 16px;
	font-weight: 600;
	color: #fff;
	white-space: nowrap;
}
.BasePreview-fullscreen__name {
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
	font-size: 13px;
	color: rgba(255, 255, 255, 0.75);
}
.BasePreview-fullscreen__actions {
	display: flex;
	align-items: center;
	gap: 8px;
	flex-shrink: 0;
	:deep(.el-button + .el-button) {
		margin-left: 0;
	}
	:deep(.el-button) {
		background: transparent;
		border-color: rgba(255, 255, 255, 0.5);
		color: #fff;
		&:hover:not(.is-disabled) {
			background: rgba(255, 255, 255, 0.15);
			border-color: #fff;
			color: #fff;
		}
		&.is-disabled {
			background: transparent;
			border-color: rgba(255, 255, 255, 0.25);
			color: rgba(255, 255, 255, 0.5);
		}
	}
	:deep(.el-button.is-circle) {
		border-color: transparent;
		&:hover:not(.is-disabled) {
			border-color: transparent;
		}
		&.is-disabled {
			border-color: transparent;
		}
	}
	:deep(.el-button--primary) {
		background: #fff;
		border-color: #fff;
		color: var(--el-color-primary);
		&:hover:not(.is-disabled) {
			background: rgba(255, 255, 255, 0.85);
			border-color: #fff;
			color: var(--el-color-primary);
		}
	}
}
.BasePreview-fullscreen__zoom {
	min-width: 48px;
	text-align: center;
	font-size: 13px;
	color: #fff;
	font-variant-numeric: tabular-nums;
}
.BasePreview-fullscreen__viewport {
	flex: 1;
	min-height: 0;
	overflow: auto;
	background: var(--el-fill-color-lighter);
	scrollbar-gutter: stable;
}
.BasePreview-fullscreen__content {
	transform-origin: 0 0;
}
</style>
