<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 08:45:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 08:45:00
 * @FilePath     : /hr-base-components-vue3/src/components/BasePreview/components/PreviewShell.vue
 * @Description  : 预览弹窗外壳（el-dialog + 地址 watch + 空态 + 70vh 内容区 + closed 事件），各类型预览组件复用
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
			v-loading="loading"
			:element-loading-text="loadingText"
			class="previewShellBody"
		>
			<slot v-if="fileUrl"></slot>
			<BaseEmpty v-else />
		</div>
		<template #footer>
			<!-- 默认仅关闭按钮；需要保存/分页等操作时由使用方通过 footer 插槽替换（插槽参数 close 用于关闭弹框） -->
			<slot
				name="footer"
				:close="close"
			>
				<el-button
					type="primary"
					@click="close"
				>
					关闭
				</el-button>
			</slot>
		</template>
	</el-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
// 显式引入：预览组件由入口用 render() 挂载到游离容器，不依赖宿主全局注册的 Element Plus 组件与指令
import { ElButton, ElDialog, vLoading } from 'element-plus'
import BaseEmpty from '../../BaseEmpty/index.vue'

defineOptions({ name: 'PreviewShell' })

const props = defineProps({
	/** 预览地址（为空时不渲染内容插槽，展示空态） */
	url: {
		type: String,
		default: ''
	},
	/** 解析/渲染加载态 */
	loading: {
		type: Boolean,
		default: false
	},
	/** 加载态文案 */
	loadingText: {
		type: String,
		default: '文件解析中'
	}
})

const emit = defineEmits<{
	/** 弹框关闭完成：由入口卸载容器，使用方在此释放预览器实例 */
	closed: []
}>()

const dialogVisible = ref(false)
/** 弹框内实际预览的地址：关闭时清空，避免图片/iframe 在关闭动画期间继续加载 */
const fileUrl = ref('')

watch(
	() => props.url,
	(newVal) => {
		if (!newVal) return
		fileUrl.value = newVal
		dialogVisible.value = true
	},
	{
		immediate: true
	}
)

const handleClosed = (): void => {
	fileUrl.value = ''
	emit('closed')
}

/** 关闭弹框（供 footer 插槽内容调用） */
const close = (): void => {
	dialogVisible.value = false
}
</script>

<style scoped lang="scss">
.previewShellBody {
	height: 70vh;
	width: 100%;
	overflow: auto;
}
</style>
