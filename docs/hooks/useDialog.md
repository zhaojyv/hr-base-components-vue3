# useDialog 命令式弹窗（详细用法）

`useDialog` 把任意组件挂载到独立 Vue 应用中，通过 `BaseDialog` 展示；支持自动/自定义 `id`、异步组件、确认与关闭拦截、动态插槽、退场动画与卸载清理。

```ts
import { useDialog } from 'hr-base-components-vue3'

const { showDialog, createDialog, closeDialog, closeAllDialog } = useDialog()
```

## 快速开始

内容组件可以是组件对象，也可以是返回模块的异步加载器：

```ts
import EditPanel from './EditPanel.vue'

const id = await showDialog(EditPanel, {
	title: '编辑',
	width: '540px',
	props: { row: { id: 1 } } // 传给 EditPanel 的 props
})

// 需要时按 id 关闭（也可由弹窗自身按钮关闭）
closeDialog(id)
```

```ts
// 异步加载：加载函数或直接传 import() 的 Promise 均可
await createDialog({
	component: () => import('./EditPanel.vue'),
	title: '编辑'
})
await showDialog(import('./EditPanel.vue'), { title: '编辑' })
```

> `id` **不是必填**：不传时自动生成 `base-dialog-<序号>`，并通过 `showDialog` / `createDialog` 的返回值返回；只有需要固定标识或复用同一弹窗（重复 id 会先销毁旧实例）时才显式指定。

## 方法总览

| 方法 | 签名 | 说明 |
| --- | --- | --- |
| `showDialog` | `(component?, options?, slots?) => Promise<string>` | component 支持同步组件 / 异步加载函数 / Promise；弹出后返回实例 id；SSR 返回空串；加载期间被取消时返回原 id 且不挂载 |
| `createDialog` | `(options) => Promise<string>` | 从 `options.component` / `options.slots` 读取组件与插槽后弹出 |
| `closeDialog` | `(id?, force?) => Promise<boolean>` | 按 id 关闭；执行 `beforeClose`（`force=true` 跳过）；返回是否已触发关闭 |
| `closeAllDialog` | `(force?) => Promise<void>` | 关闭当前 `useDialog()` 实例创建的全部弹窗 |

## UseDialogOptions

除以下字段外的属性原样透传给 `BaseDialog`（如 `title`、`width`、`showClose`、`showConfirm`、`confirmText`、`fullscreen`）。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | `string` | 弹窗容器 id；缺省自动生成；重复 id 先清理旧实例（旧实例不触发 callback） |
| `component` | `Component \| (() => Promise<{ default: Component } \| Component>) \| Promise<{ default: Component } \| Component>` | 内容组件：同步组件对象、异步加载函数、或直接传入的 Promise（如 `import('./EditPanel.vue')`） |
| `props` | `Record<string, unknown>` | 传给内容组件的 props |
| `slots` | `UseDialogSlots` | `title` / `footer` 作用于弹窗外壳，其余插槽传给内容组件 |
| `callback` | `() => void` | 关闭回调：关闭动画结束、`closeDialog` 或 `closeAllDialog` 时触发一次 |
| `confirm` | `(done: () => void) => void \| Promise<void>` | 点击「确定」的业务回调；`done` 即关闭函数（调用后自动走关闭流程，**无需再调 closeDialog**），可异步保存后再调用 |
| `beforeConfirm` | `DialogBeforeHook` | 确认前拦截；返回 `false` 或抛错阻止确认；通过后执行 `confirm`（未提供时默认关闭） |
| `beforeClose` | `DialogBeforeHook` | 关闭前拦截；返回 `false` 或抛错阻止关闭（`force` 除外） |

`DialogBeforeHook`：`() => boolean | void | Promise<boolean | void>`。

`UseDialogSlots`：`{ title?: () => VNodeChild; footer?: () => VNodeChild; [name]: () => VNodeChild }`。

## id 与实例管理

- **自动 id**：不传 `id` 时返回自动生成的 id；用返回值关闭即可。
- **自定义 id**：适合“同一业务只允许一个弹窗”（如 `id: 'edit-panel'`）；重复打开时会先销毁旧实例再创建新实例。
- **多弹窗**：不同 id 的弹窗相互独立，可同时存在；`closeAllDialog()` 只关闭当前 hook 实例创建的弹窗。
- **加载中取消**：异步组件尚未加载完成时调用 `closeDialog(id)` / `closeAllDialog()` 会取消挂载；`showDialog` 仍返回该 id，但不会出现弹窗。
- **无 id 关闭方式**：使用 `closeAllDialog()`，或由用户点击弹窗的「关闭 / 确定」按钮触发关闭。

## showDialog 用法

`showDialog(component, options?, slots?)`：第一个参数是内容组件（同步 / 异步加载函数 / Promise），`options` 为弹窗配置，`slots` 为额外插槽（与 `options.slots` 合并）。

```ts
import EditPanel from './EditPanel.vue'

// 同步组件
const id = await showDialog(EditPanel, { title: '编辑' })

// 异步加载函数
await showDialog(() => import('./EditPanel.vue'), { title: '编辑' })

// 直接传 import() Promise
await showDialog(import('./EditPanel.vue'), { title: '编辑' })

// 完整配置：BaseDialog 属性 + 内容 props + 拦截器 + 回调
const editId = await showDialog(EditPanel, {
	id: 'edit-panel', // 可选，缺省自动生成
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

- 返回值一定是 `Promise<string>`：正常挂载时返回实例 id（自动或自定义）；SSR 返回空串；异步加载期间被取消返回原 id 但不挂载。
- 组件加载失败会 `console.error` 并返回空串，不会挂载残缺弹窗。
- 需要额外插槽时用第三参数：`showDialog(EditPanel, options, { footer: () => h(...) })`。

## createDialog 用法

`createDialog(options)`：所有内容都在 `options` 中（必须有 `component`），适合把弹窗参数收敛为配置对象/配置表驱动。

```ts
import EditPanel from './EditPanel.vue'

const id = await createDialog({
	id: 'edit-panel',
	component: EditPanel, // 也可 () => import('./EditPanel.vue') 或 import('./EditPanel.vue')
	title: '编辑班次',
	width: '540px',
	props: { row: { id: 1 } },
	slots: {
		footer: () =>
			h('div', [
				h('el-button', { onClick: () => closeDialog(id) }, '关闭'),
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

closeDialog(id) // 或 closeAllDialog()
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

`options` 中除 `id` / `component` / `props` / `slots` / `callback` / `confirm` / `beforeConfirm` / `beforeClose` 外，其余字段原样透传给 `BaseDialog`（进而透传给 `el-dialog`）：

```ts
await showDialog(EditPanel, {
	title: '编辑', // 标题（title 插槽可覆盖）
	width: '540px', // el-dialog 宽度
	fullscreen: false, // 是否全屏
	showClose: true, // 默认关闭按钮
	showConfirm: true, // 默认确定按钮
	closeText: '取消',
	confirmText: '保存',
	top: '8vh' // 其他 el-dialog 属性同样可透传
})
```

## 关闭弹窗

```ts
const id = await showDialog(DetailPanel, { title: '详情' })

const closed = await closeDialog(id) // 执行 beforeClose
const forced = await closeDialog(id, true) // 跳过 beforeClose
await closeAllDialog() // 关闭本实例全部弹窗（逐个执行 beforeClose）
await closeAllDialog(true) // 全部强制关闭
```

- 关闭时先触发 `BaseDialog` 退场动画，动画结束（`closed`）后卸载实例；动画事件丢失时有 500ms 兜底清理。
- 用户点击右上角关闭、默认「关闭」按钮同样会走 `beforeClose` 拦截，并自动卸载实例。
- `closeDialog` 返回值：`true` 表示已触发关闭（或强制关闭）；`false` 表示被拦截、实例不存在或正在关闭中。

`closeDialog(id, force?)`：

| 参数    | 说明                                                                        |
| ------- | --------------------------------------------------------------------------- |
| `id`    | 目标弹窗 id（`showDialog` / `createDialog` 的返回值）；不传直接返回 `false` |
| `force` | `true` 跳过 `beforeClose` 拦截；已进入退场动画的实例重复调用返回 `false`    |

`closeAllDialog(force?)`：

- 仅关闭**当前 `useDialog()` 实例**创建的弹窗；其他 hook 实例的弹窗不受影响（可各自用自己的 `closeAllDialog`）。
- 逐个弹窗执行 `beforeClose`（`force=true` 时跳过），并等待各自关闭流程返回。
- 异步加载中的弹窗会被取消挂载，不会出现。

用户点击弹窗自身「关闭 / 确定」时无需调用上述方法：实例会自动走退场动画并卸载。特别地，`confirm(done)` 中已经调用 `done()` 后不要再调 `closeDialog(id)`，`done()` 已包含完整关闭与清理流程。

## 确认与关闭拦截

执行顺序：

```
点击「确定」→ beforeConfirm（false/异常则中止）→ confirm(done)（未提供则默认 done）
点击关闭 / closeDialog → beforeClose（false/异常则中止）→ 退场动画 → 卸载
```

- `beforeConfirm` 通过后，由确认按钮触发的关闭**不再重复执行** `beforeClose`（确认已拦截过）；通过其他入口关闭仍会执行 `beforeClose`。
- 确认流程进行中（含异步等待）重复点击「确定」会被忽略；异常路径会复位，不会出现按钮失效。
- `beforeClose` 返回 `false` 或抛错时保持弹窗原状；`closeDialog(id, true)` / `closeAllDialog(true)` 可强制跳过。
- **`done()` 就是关闭**：在 `confirm` 中调用 `done()` 后不需要再调用 `closeDialog(id)`——`done()` 会触发 BaseDialog 的完整关闭流程（退场动画 → 卸载 → callback）；关闭已在进行时再调 `closeDialog` 会返回 `false`，不会重复关闭或重复回调。
- 异步保存失败时**不要调用 `done()`**，弹窗保持打开；之后可再次保存，或在外部逻辑中用 `closeDialog(id)` 主动关闭。
- 未配置 `beforeConfirm` 时，`done()` 关闭仍会执行 `beforeClose`；配置了 `beforeConfirm` 时，由 `done()` 触发的关闭会跳过 `beforeClose`（确认前已拦截）。

```ts
await showDialog(EditPanel, {
	title: '编辑',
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
})
```

## props 与插槽

```ts
import { h } from 'vue'

await showDialog(ImportResultPanel, {
	title: '导入结果',
	width: '780px',
	props: { total: 10, failCount: 2 },
	slots: {
		// 覆盖标题
		title: () => h('span', { style: 'color:#f56c6c' }, '导入结果（含失败）'),
		// 完全接管底部按钮
		footer: () =>
			h('div', [
				h('el-button', { onClick: () => closeDialog('import-result') }, '关闭'),
				h('el-button', { type: 'primary' }, '导出失败明细')
			])
	}
})
```

- 传给内容组件的具名插槽与 `default` 插槽同样放在 `slots` 中（`title` / `footer` 除外）。
- 未传 `footer` 时渲染 `BaseDialog` 的默认「关闭 / 确定」按钮，按钮显隐由 `showClose` / `showConfirm` 控制。

## 完整示例：编辑弹窗（含校验与未保存确认）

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
- 重复 `id`：旧实例直接销毁，不触发旧回调。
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
| `showDialog` / `createDialog` 必须传 id 吗？ | 不必。缺省自动生成并返回 id；固定 id 用于复用/单例场景 |
| 不保存 id 怎么关闭？ | 用 `closeAllDialog()`，或让用户点击弹窗自身关闭按钮 |
| 重复 id 会怎样？ | 先销毁旧实例（不触发旧 callback），再创建新实例 |
| 加载中关闭会怎样？ | 取消挂载，不会出现弹窗；`showDialog` 仍返回原 id |
| `confirm` 不传会关闭吗？ | 未配置 `beforeConfirm` 时与 BaseDialog 一致（不自动关闭）；配置 `beforeConfirm` 且通过后默认关闭 |
| `beforeConfirm` 通过后还会执行 `beforeClose` 吗？ | 由确认按钮触发的关闭不会重复执行；其他关闭入口仍会执行 |
| `confirm` 里已经调用了 `done()`，还需要 `closeDialog` 吗？ | 不需要。`done()` 即关闭函数，会完成退场动画、卸载与 callback；再调 `closeDialog` 返回 `false` |
| 保存失败怎么办？ | 不要调用 `done()`，弹窗保持打开；之后可再次保存，或外部用 `closeDialog(id)` 主动关闭 |
| 如何强制关闭？ | `closeDialog(id, true)` / `closeAllDialog(true)` 跳过 `beforeClose` |
| 宿主卸载会触发 callback 吗？ | 不会，同时跳过拦截并立即清理 |
| 支持多弹窗吗？ | 支持，不同 id 独立存在；`closeAllDialog` 只作用于当前 hook 实例 |

> 在线体验：见 [Hooks 在线预览](./index.md#在线预览)。
