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
	<PreviewShell :url="props.url">
		<div
			ref="videoRef"
			class="previewVideo"
		></div>
	</PreviewShell>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'
import Player from 'xgplayer'
import 'xgplayer/dist/index.min.css'
import PreviewShell from './PreviewShell.vue'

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
	}
})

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

watch(
	() => props.url,
	async (newVal) => {
		if (!newVal) return
		// 容器渲染完成后才能初始化播放器，需等一次 DOM 更新
		await nextTick()
		init(newVal)
	},
	{
		immediate: true
	}
)

// 关闭或切换预览时组件被卸载，需在此销毁播放器
onBeforeUnmount(() => {
	player?.destroy()
	player = null
})
</script>

<style scoped lang="scss">
.previewVideo {
	width: 100%;
	height: 100%;
}
</style>
