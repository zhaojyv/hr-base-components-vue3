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
	<el-dialog
		v-model="dialogVisible"
		title="预览"
		append-to-body
		destroy-on-close
		width="90%"
		@closed="handleClosed"
	>
		<div
			v-if="fileUrl"
			class="previewBody"
		>
			<div
				ref="videoRef"
				class="previewVideo"
			></div>
		</div>
		<BaseEmpty v-else />
		<template #footer>
			<el-button
				type="primary"
				plain
				@click="dialogVisible = false"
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
	</el-dialog>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import Player from 'xgplayer'
import 'xgplayer/dist/index.min.css'
import BaseEmpty from '../../BaseEmpty/index.vue'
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

const dialogVisible = ref(false)
const fileUrl = ref('')
/** 播放器挂载容器：用 ref 代替固定 DOM id，保证多实例互不干扰 */
const videoRef = ref<HTMLElement | null>(null)
let player: VideoPlayer | null = null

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
		xhr.open('GET', url, true)
		xhr.responseType = 'blob'
		xhr.onload = () => {
			if (xhr.readyState === 4 && xhr.status === 200) {
				resolve(xhr.response as Blob)
			} else {
				reject(new Error('文件下载失败'))
			}
		}
		xhr.onerror = () => reject(new Error('文件下载失败'))
		xhr.send()
	})

const handleSave = async (): Promise<void> => {
	try {
		const blob = await fetchBlob(props.url)
		const result = (await downloadFile(blob, props.name)) as { success: boolean }
		if (!result.success) ElMessage.error('文件下载失败')
	} catch (error) {
		ElMessage.error(error instanceof Error ? error.message : '文件下载失败')
	}
}

watch(
	() => props.url,
	async (newVal) => {
		if (!newVal) return
		fileUrl.value = newVal
		dialogVisible.value = true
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
	fileUrl.value = ''
	emit('closed')
}

// 入口重复预览时会直接卸载组件（render(null)），此时 @closed 不触发，需在此销毁播放器
onBeforeUnmount(() => {
	player?.destroy()
	player = null
})
</script>

<style scoped lang="scss">
.previewBody {
	height: 70vh;
	width: 100%;
}

.previewVideo {
	width: 100%;
	height: 100%;
}
</style>
