<!--
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-08-27 08:29:41
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-04 09:35:00
 * @FilePath     : /work-attendance-web/src/components/BaseSensitive/index.vue
 * @Description  : 敏感信息查看/隐藏切换组件（Vue3 script setup）
-->

<template>
	<div
		v-loading="loading"
		class="BaseSensitive"
	>
		<span>{{ displayText }}</span>
		<img
			:src="detailShow ? browseIcon : browseOffIcon"
			class="browse-icon"
			role="button"
			tabindex="0"
			:aria-label="detailShow ? '隐藏敏感信息' : '查看敏感信息'"
			@click="onDetail"
			@keydown.enter="onDetail"
		/>
	</div>
</template>

<script setup lang="ts">
import { computed, ref, watch, type PropType } from 'vue'
import { ElMessage } from 'element-plus'
import { getAdapter, resolveAdapters } from '../../config'
import { isResSuccess } from '../../utils'
import type { BaseAdapters } from '../../types/adapters'
import browseOffIcon from '../../assets/img/browseOff.png'
import browseIcon from '../../assets/img/browse.png'

defineOptions({ name: 'BaseSensitive' })

const props = defineProps({
	/** 脱敏数据（掩码后的显示值） */
	sensitiveData: {
		type: String,
		default: ''
	},
	/** 加密内容，用于通用解密接口 */
	encryption: {
		type: String,
		default: ''
	},
	/** sensitiveFields/display 接口入参（bizSource / field / uniqueId） */
	params: {
		type: Object as PropType<Record<string, unknown>>,
		default: () => ({})
	},
	/** 自定义取说明文，返回 Promise；传入后优先于 params */
	detailFn: {
		type: Function as PropType<() => Promise<unknown>>,
		default: null
	},
	/** 显示文本按 4 位一组分隔（如银行卡号），空值仍显示为空 */
	groupFour: {
		type: Boolean,
		default: false
	},
	// 组件级适配器（优先于全局配置）
	adapter: {
		type: Object as PropType<Partial<BaseAdapters>>,
		default: null
	}
})

const adapters = computed(() => resolveAdapters(props.adapter))

/** 请求加载态 */
const loading = ref(false)
/** 当前是否展示明文 */
const detailShow = ref(false)
/** 已拉取的明文数据 */
const detailData = ref<unknown>(null)
/** 明文是否已拉取（含空字符串，避免重复请求） */
const detailLoaded = ref(false)
/** 拉取明文时的脱敏值快照：行复用（sensitiveData 未变化但组件实例被复用到另一行）时用于校验明文归属 */
const detailSnapshot = ref('')

/** 是否允许展示明文：已拉取且快照与当前脱敏值一致 */
const canShowDetail = computed<boolean>(() => detailShow.value && detailSnapshot.value === props.sensitiveData)

/** 显示文本：明文优先（快照一致时），groupFour 时按 4 位分组 */
const displayText = computed<string>(() => {
	const value = canShowDetail.value ? detailData.value : props.sensitiveData
	if (value === null || value === undefined || value === '') return ''
	const text = String(value)
	return props.groupFour ? text.replace(/(.{4})/g, '$1 ').trim() : text
})

/** 取数序号：切换行/重新请求后丢弃过期响应，避免旧行明文显示到新行 */
let detailRequestSeq = 0

// 脱敏数据变化时重置状态（切换行/重新查询后需要重新取数）
// 同时在途请求的 finally 因序号不匹配不会再复位 loading，这里必须主动复位，避免单元格永久遮罩
watch(
	() => props.sensitiveData,
	() => {
		detailRequestSeq++
		detailData.value = null
		detailShow.value = false
		detailLoaded.value = false
		detailSnapshot.value = ''
		loading.value = false
	}
)

/**
 * 提交明文：序号仍有效时记录脱敏值快照并切换到明文态
 * @param data 明文数据
 * @param requestSeq 本次请求序号
 */
function commitDetail(data: unknown, requestSeq: number): void {
	if (requestSeq !== detailRequestSeq) return
	// 明文为空/缺失时保持脱敏展示，避免把脱敏文案替换成空白且无任何提示
	if (data === null || data === undefined || data === '') {
		ElMessage.warning('未获取到明文数据')
		return
	}
	detailData.value = data
	detailSnapshot.value = props.sensitiveData
	detailShow.value = true
	detailLoaded.value = true
}

/**
 * 分支一：按加密串走通用解密接口
 * @param requestSeq 本次请求序号
 */
async function fetchByEncryption(requestSeq: number): Promise<void> {
	const getDecryContent = getAdapter(adapters.value, 'getDecryContent', 'BaseSensitive')
	if (!getDecryContent) return
	const res = (await getDecryContent({ content: props.encryption })) as {
		status?: number
		message?: string
		data?: unknown
	}
	// 返回体带 status 时按统一成功口径校验（兼容仅返回 { data } 的适配器实现）
	if (res && typeof res.status === 'number' && !isResSuccess(res)) {
		if (requestSeq === detailRequestSeq) ElMessage.error(res.message || '操作失败')
		return
	}
	commitDetail(res?.data, requestSeq)
}

/**
 * 分支二：业务自定义取数（如按手机号查身份证、按工号查手机号）
 * @param requestSeq 本次请求序号
 */
async function fetchByDetailFn(requestSeq: number): Promise<void> {
	const detailFn = props.detailFn
	if (!detailFn) return
	const data = await detailFn()
	commitDetail(data, requestSeq)
}

/**
 * 分支三：按 params 调敏感信息接口
 * @param requestSeq 本次请求序号
 */
async function fetchByParams(requestSeq: number): Promise<void> {
	const getSensitiveFields = getAdapter(adapters.value, 'getSensitiveFields', 'BaseSensitive')
	if (!getSensitiveFields) return
	const res = (await getSensitiveFields(props.params)) as {
		status?: number
		message?: string
		data?: unknown
	}
	// 与 utils.isResSuccess 口径一致：status === 0 为成功
	if (!isResSuccess(res)) {
		// 序号校验：切换行后旧失败请求不再弹错，避免错误提示串行
		if (requestSeq === detailRequestSeq) ElMessage.error(res?.message || '操作失败')
		return
	}
	commitDetail(res.data, requestSeq)
}

/**
 * 切换敏感信息显示/隐藏
 */
async function onDetail(): Promise<void> {
	// 请求进行中忽略重复点击，避免同一单元格并发取数
	if (loading.value) return
	// 已拉取过明文（含空字符串）时只切换显示，不再重复请求
	if (detailLoaded.value) {
		detailShow.value = !detailShow.value
		return
	}
	const requestSeq = ++detailRequestSeq
	loading.value = true
	try {
		if (props.encryption) {
			await fetchByEncryption(requestSeq)
		} else if (props.detailFn) {
			await fetchByDetailFn(requestSeq)
		} else {
			await fetchByParams(requestSeq)
		}
	} catch (error) {
		if (requestSeq === detailRequestSeq) {
			ElMessage.error('服务异常, 请稍后!')
		}
	} finally {
		if (requestSeq === detailRequestSeq) {
			loading.value = false
		}
	}
}

// 对外暴露方法名与 Vue2 版本保持一致（页面通过 $refs 调用）
defineExpose({ onDetail, displayText })
</script>

<style scoped lang="scss">
.BaseSensitive {
	display: flex;
	align-items: center;
	justify-content: center;
	.browse-icon {
		width: 18px;
		height: 18px;
		margin-left: 10px;
		cursor: pointer;
	}
	:deep(.el-loading-spinner) {
		margin-top: -10px !important;
		.circular {
			width: 20px !important;
			height: 20px !important;
		}
	}
}
</style>
