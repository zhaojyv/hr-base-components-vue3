<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 08:45:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 08:45:00
 * @FilePath     : /hr-base-components-vue3/src/components/BaseBack/index.vue
 * @Description  : 返回按钮（Vue3 script setup，基于 vue-router 路由历史前进/后退）
 *
-->
<template>
	<el-button @click="handleBack">{{ props.text }}</el-button>
</template>

<script setup lang="ts">
import { type PropType } from 'vue'
import { useRouter } from 'vue-router'

defineOptions({ name: 'BaseBack' })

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
	router.go(props.delta)
}
</script>
