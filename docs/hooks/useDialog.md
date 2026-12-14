# useDialog 命令式弹窗（详细用法）

`useDialog` 把任意组件挂载到独立 Vue 应用中，通过 `BaseDialog` 展示；实例 id 由内部生成，支持异步组件、确认与关闭拦截、动态插槽、退场动画与卸载清理。

```ts
import { useDialog } from 'hr-base-components-vue3'

const { showDialog, createDialog, closeDialog, closeAllDialog } = useDialog()
```

## 快速开始

<ClientOnly>
	<div class="demo-block">
		<el-button type="primary" :disabled="basicDialogOpen" @click="openBasicDialog">打开 showDialog</el-button>
		<div class="demo-tip">{{ basicDialogOpen ? '弹窗已打开' : '（未打开）' }}</div>
	</div>
</ClientOnly>

内容组件可以是组件对象，也可以是返回模块的异步加载器：

```ts
import EditPanel from './EditPanel.vue'

await showDialog(EditPanel, {
	title: '编辑',
	width: '540px',
	props: { row: { id: 1 } } // 传给 EditPanel 的 props
})

// 关闭可由弹窗自身按钮触发；程序化关闭见「关闭弹窗」
```

```ts
// 异步加载：加载函数或直接传 import() 的 Promise 均可
await createDialog({
	component: () => import('./EditPanel.vue'),
	title: '编辑'
})
await showDialog(import('./EditPanel.vue'), { title: '编辑' })
```

> 实例 id 由内部生成（`base-dialog-<序号>`），通过 `showDialog` / `createDialog` 的返回值给出；关闭时把返回值传给 `closeDialog`，或直接 `closeAllDialog()`，无需在 `options` 里传 id。

## 方法总览

| 方法 | 签名 | 说明 |
| --- | --- | --- |
| `showDialog` | `(component?, options?, slots?) => Promise<string>` | component 支持同步组件 / 异步加载函数 / Promise；弹出后返回实例 id；SSR 返回空串；加载期间被取消时返回原 id 且不挂载 |
| `createDialog` | `(options) => Promise<string>` | 从 `options.component` / `options.slots` 读取组件与插槽后弹出 |
| `closeDialog` | `(id?, force?) => Promise<boolean>` | 按 id 关闭；执行 `beforeClose`（`force=true` 跳过）；返回是否已触发关闭 |
| `closeAllDialog` | `(force?) => Promise<void>` | 关闭当前页面的全部弹窗实例（跨 `useDialog()` 实例） |

## UseDialogOptions

除以下字段外的属性原样透传给 `BaseDialog`（如 `title`、`width`、`showClose`、`showConfirm`、`confirmText`、`fullscreen`）。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `component` | `Component \| (() => Promise<{ default: Component } \| Component>) \| Promise<{ default: Component } \| Component>` | 内容组件：同步组件对象、异步加载函数、或直接传入的 Promise（如 `import('./EditPanel.vue')`） |
| `props` | `Record<string, unknown>` | 传给内容组件的 props |
| `slots` | `UseDialogSlots` | `title` / `footer` 作用于弹窗外壳，其余插槽传给内容组件 |
| `zIndex` | `number` | 弹窗层级（透传 `el-dialog` 的 `z-index`）；缺省自动递增，后打开的弹窗在上层 |
| `callback` | `() => void` | 关闭回调：关闭动画结束、`closeDialog` 或 `closeAllDialog` 时触发一次 |
| `confirm` | `(done: () => void) => void \| Promise<void>` | 点击「确定」的业务回调；`done` 即关闭函数（调用后自动走关闭流程，**无需再调 closeDialog**），可异步保存后再调用 |
| `close` | `() => void` | 用户取消回调：点击默认「关闭」按钮或右上角关闭时触发；确认关闭与 `closeDialog` / `closeAllDialog` 不触发，也不拦截关闭（拦截用 `beforeClose`） |
| `beforeConfirm` | `DialogBeforeHook` | 确认前拦截；返回 `false` 或抛错阻止确认；通过后执行 `confirm`（未提供时默认关闭） |
| `beforeClose` | `DialogBeforeHook` | 关闭前拦截；返回 `false` 或抛错阻止关闭（`force` 除外） |

> `modelValue` 由组件内部维护，传入会被忽略；关闭弹窗使用返回值调用 `closeDialog(id)`，或 `closeAllDialog()`。

`DialogBeforeHook`：`() => boolean | void | Promise<boolean | void>`。

`UseDialogSlots`：`{ title?: () => VNodeChild; footer?: () => VNodeChild; [name]: () => VNodeChild }`。

## 实例管理

- **实例 id**：每次调用由内部生成（`base-dialog-<序号>`）并通过返回值给出，关闭时用返回值即可，无需自己维护。
- **多弹窗**：每次调用创建的弹窗相互独立，可同时存在；`closeAllDialog()` 关闭当前页面的全部弹窗实例（跨 `useDialog()` 实例）。
- **加载中取消**：异步组件尚未加载完成时，`closeAllDialog()` 可取消当前页面所有加载中的弹窗；加载期间尚未返回 id，无法按 id 单独取消。
- **不记返回值的关闭方式**：使用 `closeAllDialog()`，或由用户点击弹窗的「关闭 / 确定」按钮触发关闭。

## showDialog 用法

`showDialog(component, options?, slots?)`：第一个参数是内容组件（同步 / 异步加载函数 / Promise），`options` 为弹窗配置，`slots` 为额外插槽（与 `options.slots` 合并）。

```ts
import EditPanel from './EditPanel.vue'

// 同步组件
await showDialog(EditPanel, { title: '编辑' })

// 异步加载函数
await showDialog(() => import('./EditPanel.vue'), { title: '编辑' })

// 直接传 import() Promise
await showDialog(import('./EditPanel.vue'), { title: '编辑' })

// 完整配置：BaseDialog 属性 + 内容 props + 拦截器 + 回调
await showDialog(EditPanel, {
	title: '编辑班次',
	width: '540px',
	fullscreen: false,
	showClose: true,
	showConfirm: true,
	closeText: '取消',
	confirmText: '保存',
	props: { row: { id: 1 } },
	beforeConfirm: () => isFormValid(),
	beforeClose: () => canLeave(),
	confirm: async (done) => {
		await save()
		done()
	},
	callback: () => console.log('编辑弹窗已关闭')
})
```

- 返回值一定是 `Promise<string>`：正常挂载时返回内部生成的实例 id；SSR 返回空串；异步加载期间被取消返回原 id 但不挂载。
- 组件加载失败会 `console.error` 并返回空串，不会挂载残缺弹窗。
- 需要额外插槽时用第三参数：`showDialog(EditPanel, options, { footer: () => h(...) })`。

## createDialog 用法

<ClientOnly>
	<div class="demo-block">
		<el-button type="primary" :disabled="createDialogOpen" @click="openCreateDialog">打开 createDialog</el-button>
		<div class="demo-tip">{{ createDialogOpen ? '弹窗已打开' : '（未打开）' }}</div>
	</div>
</ClientOnly>

`createDialog(options)`：所有内容都在 `options` 中（必须有 `component`），适合把弹窗参数收敛为配置对象/配置表驱动。

```ts
import EditPanel from './EditPanel.vue'

await createDialog({
	component: EditPanel, // 也可 () => import('./EditPanel.vue') 或 import('./EditPanel.vue')
	title: '编辑班次',
	width: '540px',
	props: { row: { id: 1 } },
	slots: {
		// 接管底部按钮：关闭全部（本例仅一个弹窗）
		footer: () =>
			h('div', [
				h('el-button', { onClick: () => closeAllDialog() }, '关闭'),
				h('el-button', { type: 'primary' }, '保存')
			])
	},
	beforeConfirm: () => isFormValid(),
	beforeClose: () => canLeave(),
	confirm: async (done) => {
		await save()
		done()
	},
	callback: () => console.log('编辑弹窗已关闭')
})
```

showDialog 与 createDialog 的差异：

| 对比项          | showDialog                                         | createDialog                     |
| --------------- | -------------------------------------------------- | -------------------------------- |
| 内容组件位置    | 第一参数                                           | `options.component`              |
| 适用场景        | 直接触发弹窗                                       | 配置对象 / 配置表 / 封装工厂驱动 |
| options / slots | 第二、三参数                                       | `options` / `options.slots`      |
| 返回与关闭      | 返回 id，可 `closeDialog(id)` / `closeAllDialog()` | 同左                             |

> 两者使用同一套配置、拦截与清理逻辑；组件缺失时都会报错并返回空串。

## 透传 BaseDialog 配置

`options` 中除 `component` / `props` / `slots` / `callback` / `close` / `confirm` / `beforeConfirm` / `beforeClose` / `modelValue` 外，其余字段原样透传给 `BaseDialog`（进而透传给 `el-dialog`）：

```ts
await showDialog(EditPanel, {
	title: '编辑', // 标题（title 插槽可覆盖）
	width: '540px', // el-dialog 宽度
	fullscreen: false, // 是否全屏
	showClose: true, // 默认关闭按钮
	showConfirm: true, // 默认确定按钮
	closeText: '取消',
	confirmText: '保存',
	top: '8vh', // 其他 el-dialog 属性同样可透传
	zIndex: 3000 // 固定弹窗层级；缺省自动递增
})
```

## 关闭弹窗

<ClientOnly>
	<div class="demo-block">
		<el-button type="primary" @click="openCloseDialog">打开弹窗</el-button>
		<el-button @click="closeAll">全部关闭</el-button>
		<div class="demo-tip">{{ closeTip }}</div>
	</div>
</ClientOnly>

- 关闭时先触发 `BaseDialog` 退场动画，动画结束（`closed`）后卸载实例；动画事件丢失时有 500ms 兜底清理。
- 用户点击右上角关闭、默认「关闭」按钮同样会走 `beforeClose` 拦截，并自动卸载实例。

### closeDialog 用法

关闭指定实例：`id` 为 `showDialog` / `createDialog` 的返回值（内部生成，无需外部定义）。

```ts
const id = await showDialog(DetailPanel, { title: '详情' })

const closed = await closeDialog(id) // 执行 beforeClose，返回是否已触发关闭
const forced = await closeDialog(id, true) // 跳过 beforeClose，始终返回 true
```

| 参数    | 说明                                                                                         |
| ------- | -------------------------------------------------------------------------------------------- |
| `id`    | 目标弹窗 id（`showDialog` / `createDialog` 的返回值）；不传直接返回 `false`                  |
| `force` | `true` 跳过 `beforeClose` 拦截并始终返回 `true`；非 force 的重复调用在退场动画中返回 `false` |

### closeAllDialog 用法

```ts
await closeAllDialog() // 关闭当前页面全部弹窗（逐个执行 beforeClose）
await closeAllDialog(true) // 全部强制关闭
```

- 关闭**当前页面的全部弹窗实例**（不论由哪个 `useDialog()` 创建）；`force=true` 时跳过 `beforeClose`。
- 逐个弹窗执行 `beforeClose`（`force=true` 时跳过），并等待各自关闭流程返回。
- 异步加载中的弹窗会被取消挂载，不会出现。

用户点击弹窗自身「关闭 / 确定」时无需调用上述方法：实例会自动走退场动画并卸载。特别地，`confirm(done)` 中已经调用 `done()` 后不要再调 `closeDialog(id)`，`done()` 已包含完整关闭与清理流程。

## 确认与关闭拦截

<ClientOnly>
	<div class="demo-block">
		<el-button type="primary" @click="openInterceptDialog">打开拦截示例</el-button>
		<div class="demo-tip">{{ interceptTip }}</div>
	</div>
</ClientOnly>

执行顺序：

```text
点击「确定」→ beforeConfirm（false/异常则中止）→ confirm(done)（未配置 beforeConfirm 时 done 仍执行 beforeClose）→ 退场动画 → 卸载 → callback
点击「关闭」/ 右上角 → beforeClose（false/异常则中止）→ close 回调 → 退场动画 → 卸载 → callback
closeDialog / closeAllDialog → beforeClose（false/异常则中止）→ 退场动画 → 卸载 → callback（不触发 close）
```

- **`close` 只在用户取消时触发**（默认关闭按钮 / 右上角），确认关闭与程序化关闭不触发；需要任何关闭都通知时用 `callback`。
- `beforeConfirm` 通过后，由确认按钮触发的关闭**不再重复执行** `beforeClose`（确认已拦截过）；通过其他入口关闭仍会执行 `beforeClose`。
- **异步确认**：`confirm` 支持返回 Promise（`async` / `await`）；等待期间「确定」按钮保持 loading，完成后调用 `done()` 关闭，失败时不要调用 `done()`。
- 确认流程进行中（含异步等待）重复点击「确定」会被忽略；异常路径会复位，不会出现按钮失效。
- `beforeClose` 返回 `false` 或抛错时保持弹窗原状；`closeDialog(id, true)` / `closeAllDialog(true)` 可强制跳过。
- **`done()` 就是关闭**：在 `confirm` 中调用 `done()` 后不需要再调用 `closeDialog(id)`——`done()` 会触发 BaseDialog 的完整关闭流程（退场动画 → 卸载 → callback）；关闭已在进行时再调 `closeDialog` 会返回 `false`，不会重复关闭或重复回调。
- 异步保存失败时**不要调用 `done()`**，弹窗保持打开；之后可再次保存，或在外部逻辑中用 `closeDialog(id)` 主动关闭。
- 未配置 `beforeConfirm` 时，`done()` 关闭仍会执行 `beforeClose`；配置了 `beforeConfirm` 时，由 `done()` 触发的关闭会跳过 `beforeClose`（确认前已拦截）。

```ts
await showDialog(EditPanel, {
	title: '编辑',
	close: () => {
		// 用户点击默认「关闭」或右上角：仅通知，不阻止关闭
	},
	beforeConfirm: async () => {
		// 自定义校验未通过则不关闭
		return validateForm()
	},
	beforeClose: async () => {
		if (!isDirty.value) return true
		// 有未保存内容时二次确认
		return ElMessageBox.confirm('内容尚未保存，确定关闭？', '提示')
			.then(() => true)
			.catch(() => false)
	},
	confirm: async (done) => {
		await save()
		done()
	}
})
```

## props 与插槽

<ClientOnly>
	<div class="demo-block">
		<el-button type="primary" @click="openSlotDialog">打开带插槽弹窗</el-button>
		<div class="demo-tip">{{ slotTip }}</div>
	</div>
</ClientOnly>

```ts
import { h } from 'vue'

await showDialog(ImportResultPanel, {
	title: '导入结果',
	width: '780px',
	props: { total: 10, failCount: 2 },
	slots: {
		// 覆盖标题
		title: () => h('span', { style: 'color:#f56c6c' }, '导入结果（含失败）'),
		// 完全接管底部按钮：关闭全部（本例仅一个弹窗）
		footer: () =>
			h('div', [
				h('el-button', { onClick: () => closeAllDialog() }, '关闭'),
				h('el-button', { type: 'primary' }, '导出失败明细')
			])
	}
})
```

- 传给内容组件的具名插槽与 `default` 插槽同样放在 `slots` 中（`title` / `footer` 除外）。
- 未传 `footer` 时渲染 `BaseDialog` 的默认「关闭 / 确定」按钮，按钮显隐由 `showClose` / `showConfirm` 控制。

## 完整示例：编辑弹窗（含校验与未保存确认）

<ClientOnly>
	<div class="demo-block">
		<el-button type="primary" @click="openEditDialog">打开编辑弹窗</el-button>
		<div class="demo-tip">表单数据：{{ editFormText }}；{{ editTip }}</div>
	</div>
</ClientOnly>

```ts
// host.ts
import { reactive, computed } from 'vue'
import { useDialog } from 'hr-base-components-vue3'
import EditPanel from './EditPanel.vue'

const { showDialog } = useDialog()

const form = reactive({ name: '', dept: '' })
const initial = JSON.stringify(form)
const isDirty = computed(() => JSON.stringify(form) !== initial)

function isFormValid(): boolean {
	return !!form.name.trim() && !!form.dept
}

async function openEditor(): Promise<void> {
	await showDialog(EditPanel, {
		title: '编辑班次',
		width: '540px',
		props: { form }, // EditPanel 通过 props.form 读写宿主响应式对象
		beforeConfirm: () => isFormValid(),
		beforeClose: async () => {
			if (!isDirty.value) return true
			return ElMessageBox.confirm('内容尚未保存，确定关闭？', '提示')
				.then(() => true)
				.catch(() => false)
		},
		confirm: async (done) => {
			await save(form) // 模拟保存；失败时不要调用 done，弹窗保持打开
			ElMessage.success('保存成功')
			done() // done 即关闭并清理，无需再调 closeDialog
		},
		callback: () => console.log('编辑弹窗已关闭')
	})
}
```

```vue
<!-- EditPanel.vue：内容组件只用 props，不依赖宿主上下文 -->
<script setup lang="ts">
const props = defineProps<{ form: { name: string; dept: string } }>()
</script>

<template>
	<el-form label-width="80px">
		<el-form-item label="班次名称">
			<el-input v-model="props.form.name" />
		</el-form-item>
		<el-form-item label="适用部门">
			<el-select v-model="props.form.dept">
				<el-option label="人力资源部" value="HR" />
				<el-option label="研发中心" value="RD" />
			</el-select>
		</el-form-item>
	</el-form>
</template>
```

## 生命周期与清理

- 关闭使用 `BaseDialog` 的退场动画，动画结束（`closed`）后卸载应用并移除容器。
- **宿主组件 / `effectScope` 卸载**时，立即销毁本实例创建的弹窗：跳过拦截、**不触发** `callback`，避免回调访问已卸载状态。
- 每次调用内部生成唯一 id，弹窗实例之间互不影响。
- 关闭回调 `callback` 每次弹窗生命周期只触发一次；弹窗自身按钮、`closeDialog`、`closeAllDialog` 均会触发（宿主卸载除外）。

## 独立应用限制（重要）

弹窗运行在独立 Vue 应用内，而不是宿主应用：

- 已自动注册 Element Plus，内容组件可直接使用 `el-*` 组件；宿主仍需引入 Element Plus 样式。
- **不继承**宿主的 `vue-router`、Pinia、`provide` 注入、locale、全局组件注册与插件：
    - 内容组件如需这些能力，请改为通过 `props` 传入，或把依赖封装在内容组件内部；
    - 需要宿主上下文（router、inject、store）的复杂弹窗，建议直接在模板中使用 `BaseDialog` 组件，而不是 `useDialog`。
- SSR 环境调用 `showDialog` / `createDialog` 会警告并返回空串，不执行 DOM 操作。

## 常见问题

| 问题 | 结论 |
| --- | --- |
| `showDialog` / `createDialog` 需要自己维护 id 吗？ | 不需要。id 由内部生成并通过返回值给出，关闭时用返回值或 `closeAllDialog()` |
| 不保存返回值怎么关闭？ | 用 `closeAllDialog()`，或让用户点击弹窗自身关闭按钮 |
| 加载中关闭会怎样？ | `closeAllDialog()` 会取消加载中的弹窗，不会出现；`showDialog` 仍返回原 id |
| `confirm` 不传会关闭吗？ | 未配置 `beforeConfirm` 时与 BaseDialog 一致（不自动关闭）；配置 `beforeConfirm` 且通过后默认关闭 |
| `beforeConfirm` 通过后还会执行 `beforeClose` 吗？ | 由确认按钮触发的关闭不会重复执行；其他关闭入口仍会执行 |
| `confirm` 里已经调用了 `done()`，还需要 `closeDialog` 吗？ | 不需要。`done()` 即关闭函数，会完成退场动画、卸载与 callback；再调 `closeDialog` 返回 `false` |
| `close` 和 `callback` 有什么区别？ | `close` 仅在用户取消（默认关闭按钮 / 右上角）时、退场动画开始前触发；`callback` 在任意方式关闭的动画结束后触发一次（含确认、`closeDialog` / `closeAllDialog`） |
| 保存失败怎么办？ | 不要调用 `done()`，弹窗保持打开；之后可再次保存，或外部用 `closeDialog(id)` 主动关闭 |
| 如何强制关闭？ | `closeDialog(id, true)` / `closeAllDialog(true)` 跳过 `beforeClose` |
| 宿主卸载会触发 callback 吗？ | 不会，同时跳过拦截并立即清理 |
| 支持多弹窗吗？ | 支持，每次调用创建的弹窗相互独立；`closeAllDialog` 关闭当前页面的全部弹窗实例（跨 `useDialog()`） |
| 多个弹窗如何控制上下层级？ | 缺省按打开顺序自动递增，后打开的在上层；需要固定层级时传 `zIndex`（透传 `el-dialog` 的 `z-index`） |

> 本页各用法均提供在线预览，可直接交互；Hooks 总览见 [Hooks 工具](./index.md)。

<script setup lang="ts">
import { computed, defineComponent, h, onBeforeUnmount, reactive, ref, type PropType } from 'vue'
import { ElButton, ElInput, ElMessage, ElMessageBox, ElOption, ElSelect } from 'element-plus'
import { useDialog } from '../../src/index'

/** 通用文本内容组件 */
const TextPanel = defineComponent({
	props: {
		message: { type: String, default: '' }
	},
	setup(props) {
		return () => h('div', { style: 'padding: 8px 0; line-height: 24px' }, props.message)
	}
})

/** 快速开始：showDialog */
const basicDialogApi = useDialog()
const basicDialogOpen = ref(false)
async function openBasicDialog(): Promise<void> {
	if (basicDialogOpen.value) return
	basicDialogOpen.value = true
	const id = await basicDialogApi.showDialog(TextPanel, {
		title: '快速开始',
		width: '480px',
		props: { message: '来自内容组件的 props：Hello useDialog' },
		confirm: (done: () => void) => done(),
		callback: () => {
			basicDialogOpen.value = false
		}
	})
	if (!id) basicDialogOpen.value = false
}

/** createDialog 用法 */
const createDialogApi = useDialog()
const createDialogOpen = ref(false)
async function openCreateDialog(): Promise<void> {
	if (createDialogOpen.value) return
	createDialogOpen.value = true
	const id = await createDialogApi.createDialog({
		component: TextPanel,
		title: 'createDialog 示例',
		width: '520px',
		props: { message: '通过 options.component 传入内容组件' },
		confirm: (done: () => void) => done(),
		callback: () => {
			createDialogOpen.value = false
		}
	})
	if (!id) createDialogOpen.value = false
}

/** 关闭弹窗 */
const closeDialogApi = useDialog()
const closeTip = ref('（未打开）')
async function openCloseDialog(): Promise<void> {
	await closeDialogApi.showDialog(TextPanel, {
		title: '关闭弹窗示例',
		width: '480px',
		props: { message: '可用弹窗自身按钮或「全部关闭」关闭' },
		confirm: (done: () => void) => done(),
		callback: () => {
			closeTip.value = '弹窗已关闭（callback 触发）'
		}
	})
	closeTip.value = '已打开'
}
async function closeAll(): Promise<void> {
	await closeDialogApi.closeAllDialog()
	closeTip.value = 'closeAllDialog 已执行'
}

/** 确认与关闭拦截 */
const interceptDialogApi = useDialog()
const interceptTip = ref('（未打开）')
async function openInterceptDialog(): Promise<void> {
	await interceptDialogApi.showDialog(TextPanel, {
		title: '确认与关闭拦截',
		width: '520px',
		props: { message: '点击「确定」会先执行 beforeConfirm，再异步保存后关闭' },
		close: () => {
			ElMessage.info('用户取消（close 回调）')
		},
		beforeConfirm: async () => {
			try {
				await ElMessageBox.confirm('beforeConfirm 拦截：是否继续确认？', '提示')
				interceptTip.value = 'beforeConfirm 通过，准备执行 confirm'
				return true
			} catch {
				interceptTip.value = 'beforeConfirm 已取消，弹窗保持打开'
				return false
			}
		},
		confirm: async (done: () => void) => {
			ElMessage.info('异步保存中…')
			await new Promise((resolve) => setTimeout(resolve, 600))
			ElMessage.success('confirm 执行并关闭')
			done()
		},
		callback: () => {
			interceptTip.value = '弹窗已关闭（callback 触发）'
		}
	})
	interceptTip.value = '已打开拦截示例'
}

/** props 与插槽 */
const slotDialogApi = useDialog()
const slotDialogId = ref('')
const slotTip = ref('（未打开）')
async function openSlotDialog(): Promise<void> {
	slotDialogId.value = await slotDialogApi.showDialog(TextPanel, {
		title: '默认标题',
		width: '520px',
		props: { message: '内容组件由 props 接收数据' },
		slots: {
			title: () => h('span', { style: 'color: #f56c6c' }, '自定义标题（title 插槽）'),
			footer: () =>
				h('div', { style: 'display: flex; justify-content: flex-end; gap: 8px' }, [
					h(
						ElButton,
						{
							onClick: () => {
								slotTip.value = '已点击 footer 关闭'
								slotDialogApi.closeDialog(slotDialogId.value)
							}
						},
						() => '关闭'
					),
					h(
						ElButton,
						{
							type: 'primary',
							onClick: () => {
								slotTip.value = '已点击 footer 导出失败明细'
							}
						},
						() => '导出失败明细'
					)
				])
		}
	})
	slotTip.value = `已打开：${slotDialogId.value}`
}

/** 完整示例：编辑弹窗（含校验与未保存确认） */
const EditPanel = defineComponent({
	props: {
		form: { type: Object as PropType<{ name: string; dept: string }>, required: true }
	},
	setup(props) {
		return () => [
			h('div', { style: 'display: flex; flex-direction: column; gap: 12px; padding: 4px 0' }, [
				h(ElInput, {
					modelValue: props.form.name,
					placeholder: '请输入班次名称',
					'onUpdate:modelValue': (value: string) => {
						props.form.name = value
					}
				}),
				h(
					ElSelect,
					{
						modelValue: props.form.dept,
						placeholder: '请选择适用部门',
						'onUpdate:modelValue': (value: string) => {
							props.form.dept = value
						}
					},
					{
						default: () => [
							h(ElOption, { label: '人力资源部', value: 'HR' }),
							h(ElOption, { label: '研发中心', value: 'RD' })
						]
					}
				)
			])
		]
	}
})
const editDialogApi = useDialog()
const editForm = reactive({ name: '', dept: '' })
const editInitial = ref(JSON.stringify(editForm))
const editDirty = computed(() => JSON.stringify(editForm) !== editInitial.value)
const editFormText = computed(() => JSON.stringify(editForm))
const editTip = ref('（未保存）')
let editSaveTimer: ReturnType<typeof setTimeout> | null = null
async function openEditDialog(): Promise<void> {
	await editDialogApi.showDialog(EditPanel, {
		title: '编辑班次（完整示例）',
		width: '540px',
		props: { form: editForm },
		beforeConfirm: () => {
			if (!editForm.name.trim()) {
				ElMessage.warning('请输入班次名称')
				return false
			}
			if (!editForm.dept) {
				ElMessage.warning('请选择适用部门')
				return false
			}
			return true
		},
		beforeClose: async () => {
			if (!editDirty.value) return true
			try {
				await ElMessageBox.confirm('内容尚未保存，确定关闭？', '提示')
				return true
			} catch {
				return false
			}
		},
		confirm: async (done: () => void) => {
			await new Promise<void>((resolve) => {
				editSaveTimer = setTimeout(() => {
					editSaveTimer = null
					resolve()
				}, 300)
			})
			editInitial.value = JSON.stringify(editForm)
			editTip.value = `已保存：${JSON.stringify(editForm)}`
			ElMessage.success('保存成功')
			done()
		},
		callback: () => {
			editTip.value = '弹窗已关闭'
		}
	})
	editTip.value = '编辑弹窗已打开'
}

onBeforeUnmount(() => {
	if (editSaveTimer) {
		clearTimeout(editSaveTimer)
		editSaveTimer = null
	}
})
</script>
