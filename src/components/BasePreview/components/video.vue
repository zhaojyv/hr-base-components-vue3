<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 08:45:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 08:45:00
 * @FilePath     : /hr-base-components-vue3/src/components/BasePreview/components/video.vue
 * @Description  : 视频预览（xgplayer，重依赖由宿主安装）
 *
-->
<template>
	<PreviewShell
		:url="props.url"
		@closed="handleClosed"
	>
		<div
			ref="videoRef"
			class="previewVideo"
		></div>
		<template #footer="{ close }">
			<el-button
				type="primary"
				plain
				@click="close"
			>
				关闭
			</el-button>
			<el-button
				type="primary"
				@click="handleSave"
			>
				保存
			</el-button>
		</template>
	</PreviewShell>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { ElButton, ElMessage } from 'element-plus'
import Player from 'xgplayer'
import 'xgplayer/dist/index.min.css'
import PreviewShell from './PreviewShell.vue'
import { downloadFile } from '../../../utils/download'

defineOptions({ name: 'VideoPreview' })

/** 播放器实例（xgplayer Player：组件内只依赖销毁能力） */
interface VideoPlayer {
	destroy: () => void
}

const props = defineProps({
	/** 视频文件地址 */
	url: {
		type: String,
		default: ''
	},
	/** 保存文件名 */
	name: {
		type: String,
		default: ''
	}
})

const emit = defineEmits<{
	/** 弹框关闭完成：由入口卸载容器 */
	closed: []
}>()

/** 播放器挂载容器：用 ref 代替固定 DOM id，保证多实例互不干扰 */
const videoRef = ref<HTMLElement | null>(null)
let player: VideoPlayer | null = null
/** 保存用的下载请求：组件销毁时中断，避免关闭后仍在后台下载 */
let downloadXhr: XMLHttpRequest | null = null
/** 组件是否已销毁：销毁后中断的下载不再提示错误 */
let disposed = false

/** 初始化播放器 */
const init = (url: string): void => {
	if (!videoRef.value) return
	player?.destroy()
	player = new Player({
		el: videoRef.value,
		url,
		height: '100%',
		width: '100%',
		autoplay: false,
		volume: 0,
		lang: 'zh-cn'
	}) as VideoPlayer
}

/** 拉取文件二进制：保存按钮沿用 blob 下载，避免直接 a[href] 在跨域时变成打开新页面 */
const fetchBlob = (url: string): Promise<Blob> =>
	new Promise((resolve, reject) => {
		const xhr = new XMLHttpRequest()
		downloadXhr = xhr
		xhr.open('GET', url, true)
		xhr.responseType = 'blob'
		xhr.onload = () => {
			downloadXhr = null
			if (xhr.readyState === 4 && xhr.status === 200) {
				resolve(xhr.response as Blob)
			} else {
				reject(new Error('文件下载失败'))
			}
		}
		// 失败/中断/超时都要 reject，否则 Promise 永远挂起、文件下载失败无感知
		// 不主动设置 xhr.timeout：大文件下载耗时不可控，超时由宿主网络层决定（设置后 ontimeout 才可能触发）
		xhr.onerror = () => {
			downloadXhr = null
			reject(new Error('文件下载失败'))
		}
		xhr.onabort = () => {
			downloadXhr = null
			reject(new Error('文件下载已取消'))
		}
		xhr.ontimeout = () => {
			downloadXhr = null
			reject(new Error('文件下载超时'))
		}
		xhr.send()
	})

const handleSave = async (): Promise<void> => {
	// 已有下载在途：忽略重复点击，避免覆盖 downloadXhr 导致前一个请求无法中断
	if (downloadXhr) return
	try {
		const blob = await fetchBlob(props.url)
		if (disposed) return
		const result = (await downloadFile(blob, props.name)) as { success: boolean }
		if (!result.success) ElMessage.error('文件下载失败')
	} catch (error) {
		// 关闭弹框触发的主动中断不算错误，无需提示
		if (disposed) return
		ElMessage.error(error instanceof Error ? error.message : '文件下载失败')
	}
}

watch(
	() => props.url,
	async (newVal) => {
		if (!newVal) return
		// 弹框内容渲染完成后容器才存在，需等一次 DOM 更新再初始化播放器
		await nextTick()
		init(newVal)
	},
	{
		immediate: true
	}
)

const handleClosed = (): void => {
	player?.destroy()
	player = null
	emit('closed')
}

// 入口重复预览时会直接卸载组件（render(null)），此时 @closed 不触发，需在此销毁播放器并中断下载
onBeforeUnmount(() => {
	disposed = true
	player?.destroy()
	player = null
	downloadXhr?.abort()
	downloadXhr = null
})
</script>

<style scoped lang="scss">
.previewVideo {
	width: 100%;
	height: 100%;
}
</style>
