<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 08:45:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 08:45:00
 * @FilePath     : /hr-base-components-vue3/src/components/BaseImport/index.vue
 * @Description  : 文件导入按钮（Vue3 script setup；点击后选择文件，通过 change 事件回传 File）
 *
-->
<template>
	<el-button
		:type="props.type"
		:icon="showIcon ? Upload : undefined"
		v-bind="$attrs"
		@click="handleUpload"
	>
		<span>{{ props.text }}</span>
	</el-button>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref, type PropType } from 'vue'
import { ElButton } from 'element-plus'
import { Upload } from '@element-plus/icons-vue'

defineOptions({ name: 'BaseImport', inheritAttrs: false })

type ButtonType = 'primary' | 'success' | 'warning' | 'info' | 'danger' | 'text' | 'default'

const props = defineProps({
	/** 按钮类型 */
	type: {
		type: String as PropType<ButtonType>,
		default: 'primary'
	},
	/** 按钮文字 */
	text: {
		type: String,
		default: '导入'
	},
	/** 是否展示上传图标 */
	showIcon: {
		type: Boolean,
		default: true
	},
	/** 可选文件类型 */
	accept: {
		type: String,
		default: '.xls,.xlsx'
	}
})

const emit = defineEmits<{
	/** 选中文件回传 File；未选择（取消）时回传空串 */
	change: [file: File | '']
}>()

/** 当前实例专属的隐藏 input：避免多实例共用固定 DOM id 时相互覆盖 */
const inputRef = ref<HTMLInputElement | null>(null)

/** 选择文件后回传并复位 input，保证同一文件可重复选择 */
const handleFileChange = (event: Event): void => {
	const input = event.target as HTMLInputElement
	const file = input.files && input.files.length > 0 ? input.files[0] : ''
	input.value = ''
	emit('change', file)
}

/** 在组件内创建隐藏 input 并挂到 body（不参与布局，type=file 无法用 CSS 隐藏点击） */
const createInput = (): HTMLInputElement => {
	const input = document.createElement('input')
	input.type = 'file'
	input.accept = props.accept
	input.style.cssText = 'opacity: 0; position: absolute; left: -2000%;'
	input.addEventListener('change', handleFileChange)
	document.body.appendChild(input)
	return input
}

const handleUpload = (): void => {
	if (!inputRef.value) inputRef.value = createInput()
	// accept 可能被父级动态修改，点击前同步一次
	inputRef.value.accept = props.accept
	inputRef.value.click()
}

onMounted(() => {
	if (typeof document === 'undefined') return
	inputRef.value = createInput()
})

onUnmounted(() => {
	if (!inputRef.value) return
	inputRef.value.removeEventListener('change', handleFileChange)
	inputRef.value.remove()
	inputRef.value = null
})
</script>
