# Hooks 工具

组件库内置的通用 hooks：命令式弹窗、表单校验规则、防抖与节流。均可从包根入口具名导入：

```ts
import { useDialog, useValidator, useDebounce, useThrottle } from 'hr-base-components-vue3'
```

## useValidator 表单校验

返回一组与 Element Plus `FormItemRule` 兼容的校验规则，可直接展开到 `el-form` 的 `:rules`（或 BaseForm 的 `rules`）：

```vue
<script setup lang="ts">
import { reactive } from 'vue'
import { useValidator } from 'hr-base-components-vue3'

const rules = useValidator()
const form = reactive({ phone: '', email: '' })
</script>

<template>
	<el-form :model="form" :rules="rules">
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

同一时间窗口内只执行一次；窗口内后续调用被忽略（执行首次调用的参数）。组件销毁时自动清理定时器。

```ts
import { useThrottle } from 'hr-base-components-vue3'

const { throttle } = useThrottle()
const handleScroll = throttle(() => {
	// 每 500ms 最多执行一次
}, 500)
```

## useDialog 命令式弹窗

把组件挂载到独立 Vue 应用中，通过 `BaseDialog` 展示；关闭后自动卸载并移除容器，按 `id` 管理实例避免泄漏。

```ts
import { h } from 'vue'
import { useDialog } from 'hr-base-components-vue3'
import EditPanel from './EditPanel.vue'

const { showDialog, createDialog, creatDialog, closeDialog } = useDialog()

// 方式一：直接传入组件（或异步加载器）
const id = await showDialog(
	{
		title: '编辑',
		width: '540px',
		props: { row: { id: 1 } }, // 传给内容组件
		callback: () => console.log('已关闭')
	},
	EditPanel
)

// 方式二：配置在 options 中（creatDialog 为兼容源项目的拼写）
await createDialog({
	component: () => import('./EditPanel.vue'),
	title: '编辑',
	slots: {
		footer: () => h('div', '自定义底部')
	}
})

// 按 id 关闭
closeDialog(id)
```

### UseDialogOptions

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `string` | 弹窗容器 id，缺省自动生成；重复 id 会先清理旧实例 |
| `component` | `Component \| (() => Promise<{ default: Component }>)` | 内容组件；函数按异步加载器处理 |
| `props` | `Record<string, unknown>` | 传给内容组件的 props |
| `slots` | `{ default?, footer?, [name]: () => VNodeChild }` | `footer` 作为 BaseDialog 底部插槽，其余传给内容组件 |
| `callback` | `() => void` | 关闭回调（弹窗关闭或 `closeDialog` 时触发一次） |
| 其他 | — | 原样透传给 BaseDialog（如 `title`、`width`、`showConfirm`） |

### 返回值与方法

| 方法                                             | 说明                            |
| ------------------------------------------------ | ------------------------------- |
| `showDialog(options, component?, slots?)`        | 弹出弹窗，返回 `Promise<id>`    |
| `createDialog(options)` / `creatDialog(options)` | 从 options 读取组件与插槽后弹出 |
| `closeDialog(id)`                                | 按 id 关闭并清理实例            |

### 注意事项

- 弹窗使用独立 Vue 应用，内部已注册 Element Plus；宿主只需引入 Element Plus 样式；
- SSR 环境调用 `showDialog` 直接警告并返回空串，不执行 DOM 操作；
- 内容组件中的 `v-model` 关闭逻辑请调用 BaseDialog 的关闭流程（或通过 `closeDialog(id)`），确保实例被清理。
