# Hooks 工具

组件库内置的通用 hooks：命令式弹窗、表单校验规则、防抖与节流。均可从包根入口具名导入：

```ts
import { useDialog, useValidator, useDebounce, useThrottle } from 'hr-base-components-vue3'
```

各 hook 的在线预览见对应小节。

## useValidator 表单校验

<ClientOnly>
	<div class="demo-block">
		<el-form
			ref="validateFormRef"
			:model="validateForm"
			label-width="72px"
			style="max-width: 420px"
		>
			<el-form-item
				label="手机号"
				prop="phone"
				:rules="[validatorRules.required, validatorRules.isPhone]"
			>
				<el-input
					v-model="validateForm.phone"
					placeholder="请输入手机号"
				/>
			</el-form-item>
			<el-form-item
				label="邮箱"
				prop="email"
				:rules="[validatorRules.required, validatorRules.isEmail]"
			>
				<el-input
					v-model="validateForm.email"
					placeholder="请输入邮箱"
				/>
			</el-form-item>
			<el-button
				type="primary"
				@click="submitValidate"
			>
				校验表单
			</el-button>
		</el-form>
		<div class="demo-tip">useValidator：失焦与提交时按规则校验</div>
	</div>
</ClientOnly>

返回一组与 Element Plus `FormItemRule` 兼容的校验规则，可直接展开到 `el-form` 的 `:rules`（或 BaseForm 的 `rules`）：

```vue
<script setup lang="ts">
import { reactive } from 'vue'
import { useValidator } from 'hr-base-components-vue3'

const rules = useValidator()
const form = reactive({ phone: '', email: '' })
</script>

<template>
	<el-form :model="form">
		<el-form-item label="手机号" prop="phone" :rules="[rules.required, rules.isPhone]">
			<el-input v-model="form.phone" />
		</el-form-item>
		<el-form-item label="邮箱" prop="email" :rules="[rules.required, rules.isEmail]">
			<el-input v-model="form.email" />
		</el-form-item>
	</el-form>
</template>
```

可用规则：

| key                  | 说明                                 |
| -------------------- | ------------------------------------ |
| `required`           | 必填（`trigger: blur`）              |
| `isNumber`           | 数字（含正负号与小数）               |
| `isRegNumber`        | 正整数 / 0 / 小数（小数不以 0 结尾） |
| `isStrNumber`        | 字符串形式的数字（允许前导 0）       |
| `isPhone`            | 手机号                               |
| `isPwd`              | 6-16 位字母数字组合                  |
| `isIdCard`           | 身份证号                             |
| `isEmail`            | 邮箱                                 |
| `isDigits`           | 正整数                               |
| `isCarNo`            | 车牌（含新能源车牌）                 |
| `isNumberAndNotZero` | 大于 0 的数字                        |
| `isPrice`            | 价格（0 或大于 0 的数字）            |
| `maxZero`            | 大于 0 的数字（含小数）              |

> 校验函数不会跳过空值：空串 / `null` / `undefined` 会按不通过处理。允许为空的字段请与 `required` 规则配合使用，或在字段为空时跳过该规则。

## useDebounce 防抖

<ClientOnly>
	<div class="demo-block">
		<el-input
			v-model="keyword"
			placeholder="输入关键字（防抖 500ms）"
			clearable
			style="max-width: 420px"
		/>
		<div class="demo-tip">防抖结果：{{ debouncedText || '等待输入' }}</div>
	</div>
</ClientOnly>

每个防抖函数独立计时，支持 `cancel`；在组件 / `effectScope` 销毁时自动取消未执行回调。

```ts
import { useDebounce } from 'hr-base-components-vue3'

const { debounce } = useDebounce()
const search = debounce((keyword: string) => {
	// 500ms 内只执行最后一次
}, 500)

search('a')
search('ab')
```

`debounce(fn, wait = 500, immediate = false)`：`immediate` 为 `true` 时首次调用立即执行。

## useThrottle 节流

<ClientOnly>
	<div class="demo-block">
		<el-button
			type="primary"
			@click="onRawClick"
		>
			节流点击
		</el-button>
		<div class="demo-tip">原始点击 {{ rawClicks }} 次；节流生效 {{ throttledClicks }} 次（500ms 窗口结束后执行）</div>
	</div>
</ClientOnly>

同一时间窗口内只执行一次（窗口结束后执行首次回调）；窗口内后续调用被忽略（执行首次调用的参数）。组件销毁时自动清理定时器。

```ts
import { useThrottle } from 'hr-base-components-vue3'

const { throttle } = useThrottle()
const handleScroll = throttle(() => {
	// 每 500ms 最多执行一次
}, 500)
```

## useDialog 命令式弹窗

<ClientOnly>
	<div class="demo-block">
		<el-button
			type="primary"
			@click="openDemoDialog"
		>
			打开 useDialog
		</el-button>
		<el-button @click="closeDemoDialog">关闭</el-button>
		<div class="demo-tip">useDialog：独立应用挂载内容组件（Mock 数据），支持 confirm 回调；更多拦截能力见详情页</div>
	</div>
</ClientOnly>

把组件挂载到独立 Vue 应用中，通过 `BaseDialog` 展示；实例 id 由内部自动生成，关闭可用 `closeAllDialog()`，也可由弹窗自身按钮关闭；需要精确关闭某个实例时使用 `showDialog` 的返回值调用 `closeDialog`。

```ts
import EditPanel from './EditPanel.vue'

const { showDialog, closeDialog, closeAllDialog } = useDialog()

// 打开：component 支持同步组件、异步加载函数或 import() Promise；返回值是内部生成的实例 id
const id = await showDialog(EditPanel, { title: '编辑', props: { row: { id: 1 } } })

// 关闭指定实例（force=true 跳过 beforeClose）
await closeDialog(id)
await closeDialog(id, true)

// 关闭当前页面全部弹窗（force=true 跳过 beforeClose）
await closeAllDialog()
await closeAllDialog(true)
```

支持异步组件、`props` 透传、title/footer 插槽、确认/关闭异步拦截（`beforeConfirm` / `beforeClose`）、退场动画与实例清理。完整方法、实例管理、拦截顺序、插槽、完整示例与常见问题见 **[useDialog 详细用法](./useDialog.md)**。

<script setup lang="ts">
import { defineComponent, h, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { useDebounce, useDialog, useThrottle, useValidator } from '../../src/index'

const validatorRules = useValidator()
const validateFormRef = ref()
const validateForm = reactive({ phone: '', email: '' })

function submitValidate(): void {
	validateFormRef.value?.validate((valid: boolean) => {
		ElMessage[valid ? 'success' : 'error'](valid ? '校验通过' : '校验未通过')
	})
}

const keyword = ref('')
const debouncedText = ref('')
const { debounce } = useDebounce()
const emitDebounced = debounce(() => {
	debouncedText.value = keyword.value
}, 500)
watch(keyword, emitDebounced)

const rawClicks = ref(0)
const throttledClicks = ref(0)
const { throttle } = useThrottle()
const emitThrottled = throttle(() => {
	throttledClicks.value++
}, 500)
function onRawClick(): void {
	rawClicks.value++
	emitThrottled()
}

const DemoPanel = defineComponent({
	props: {
		message: {
			type: String,
			default: ''
		}
	},
	setup(props) {
		return () => h('div', { style: 'padding: 8px 0' }, `来自 useDialog 的内容：${props.message}`)
	}
})

const { showDialog, closeDialog } = useDialog()
const demoDialogId = ref('')

async function openDemoDialog(): Promise<void> {
	demoDialogId.value = await showDialog(Promise.resolve({ default: DemoPanel }), {
		title: 'useDialog 在线预览',
		width: '480px',
		props: { message: 'Mock 数据已加载' },
		confirm: (done: () => void) => {
			ElMessage.success('已确认')
			done()
		}
	})
}

function closeDemoDialog(): void {
	closeDialog(demoDialogId.value)
}
</script>
