<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 08:45:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-25 09:00:00
 * @FilePath     : /hr-base-components-vue3/src/components/BasePreview/components/PreviewShell.vue
 * @Description  : 内嵌预览外壳（加载态 + 空态 + 100% 内容区 + 底部附加栏插槽），各类型预览组件复用
 *
-->
<template>
	<div class="PreviewShell">
		<div
			v-loading="loading"
			:element-loading-text="loadingText"
			class="previewShellBody"
		>
			<slot v-if="url"></slot>
			<BaseEmpty v-else />
		</div>
		<div
			v-if="$slots.footer"
			class="previewShellFooter"
		>
			<slot name="footer"></slot>
		</div>
	</div>
</template>

<script setup lang="ts">
// 显式引入：预览组件可能由命令式挂载到游离容器，不依赖宿主全局注册的 Element Plus 指令
import { vLoading } from 'element-plus'
import BaseEmpty from '../../BaseEmpty/index.vue'

defineOptions({ name: 'PreviewShell', inheritAttrs: false })

defineProps({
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
</script>

<style scoped lang="scss">
.PreviewShell {
	display: flex;
	flex-direction: column;
	width: 100%;
	height: 100%;
	min-height: 0;
}

.previewShellBody {
	flex: 1;
	min-height: 0;
	width: 100%;
	overflow: auto;
}

.previewShellFooter {
	flex-shrink: 0;
	display: flex;
	align-items: center;
	justify-content: center;
	padding-top: 10px;
}
</style>
