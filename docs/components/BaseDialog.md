# BaseDialog 通用弹窗

基于 `el-dialog` 的通用弹窗：支持 v-model 控制显隐、自定义标题 / 底部插槽、内容区内置滚动容器；默认提供「关闭 / 确定」按钮，确定按钮带防重复点击与 loading，也可完全接管底部操作。标题栏使用主色背景；弹窗默认距顶部 `15vh`，非全屏整体最大高度 `70vh`（全屏为 `100vh`），内容区高度按整体上限自适应。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<el-button
			type="primary"
			@click="visible = true"
		>
			打开弹窗
		</el-button>
		<BaseDialog
			v-model="visible"
			title="编辑班次"
			width="540px"
			:confirm="handleConfirm"
		>
			<el-form label-width="80px">
				<el-form-item label="班次名称">
					<el-input v-model="form.name" />
				</el-form-item>
				<el-form-item label="适用部门">
					<el-select v-model="form.dept">
						<el-option
							label="人力资源部"
							value="人力资源部"
						/>
						<el-option
							label="研发中心"
							value="研发中心"
						/>
					</el-select>
				</el-form-item>
			</el-form>
		</BaseDialog>
		<div class="demo-tip">点击按钮打开弹窗；「确定」走 confirm 回调（模拟异步保存后关闭），「关闭」与右上角关闭走默认关闭流程。</div>
	</div>
</ClientOnly>

## 适用场景

- 表单编辑 / 新增弹窗（配合 `confirm` 做异步保存）；
- 只读详情弹窗（关闭默认确定按钮，仅保留关闭）；
- 导入结果、预览、二次确认等需要自定义底部按钮的场景（`footer` 插槽）；
- 需要访问宿主 `vue-router`、Pinia、provide 上下文的弹窗（组件在宿主应用内渲染）；
- 不适合：需要从脚本任意位置唤起、且内容不依赖宿主上下文的弹窗（用 [useDialog](../hooks/useDialog.md) 命令式弹窗）。

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'

const visible = ref(false)

async function handleConfirm(done: () => void) {
	// 例如异步保存成功后关闭
	done()
}
</script>

<template>
	<BaseDialog v-model="visible" title="编辑" width="540px" :confirm="handleConfirm">
		<el-form>...</el-form>
	</BaseDialog>
</template>
```

自定义标题与底部：

```vue
<BaseDialog v-model="visible" width="780px">
	<template #title>导入结果</template>
	<!-- 内容 -->
	<template #footer>
		<el-button @click="visible = false">关闭</el-button>
		<el-button
			type="primary"
			@click="handleExport"
		>
			导出失败明细
		</el-button>
	</template>
</BaseDialog>
```

## 进阶用法

以下用法均提供在线预览，可直接交互。

### 1. 异步保存 + 防重复提交

`confirm` 入参 `done` 就是关闭函数。组件在回调返回前把确定按钮置为 `loading` 并忽略重复点击，因此不必自己加 `saving` 状态：

<ClientOnly>
	<div class="demo-block">
		<el-button
			type="primary"
			@click="asyncVisible = true"
		>
			打开新增弹窗
		</el-button>
		<BaseDialog
			v-model="asyncVisible"
			title="新增班次"
			width="540px"
			confirm-text="保存"
			:confirm="handleAsyncConfirm"
		>
			<el-form label-width="80px">
				<el-form-item label="班次名称">
					<el-input v-model="asyncForm.name" />
				</el-form-item>
			</el-form>
		</BaseDialog>
		<div class="demo-tip">
			模拟保存耗时约 600ms，期间确定按钮 loading；连点只执行一次回调。confirm 回调已执行 {{ asyncConfirmCount }} 次
		</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'

const visible = ref(false)
const form = ref({ name: '', dept: '' })

async function handleConfirm(done: () => void): Promise<void> {
	try {
		await api.saveShift(form.value)
		ElMessage.success('保存成功')
		done() // 保存成功后才关闭；失败时不调用，弹窗保持打开
	} catch (error) {
		ElMessage.error('保存失败，请重试')
	}
}
</script>

<template>
	<BaseDialog v-model="visible" title="新增班次" width="540px" confirm-text="保存" :confirm="handleConfirm">
		<el-form label-width="80px">
			<el-form-item label="班次名称">
				<el-input v-model="form.name" />
			</el-form-item>
		</el-form>
	</BaseDialog>
</template>
```

### 2. 有未保存内容时拦截关闭

组件通过 `beforeClose` 固定接管所有关闭入口，因此「关闭前二次确认」需要自己接管底部按钮：隐藏默认按钮，用 `footer` 插槽提供按钮，在取消时弹确认框：

<ClientOnly>
	<div class="demo-block">
		<el-button @click="openGuardDialog">打开编辑弹窗</el-button>
		<BaseDialog
			v-model="guardVisible"
			title="编辑班次"
			:show-close="false"
			:show-confirm="false"
		>
			<el-form label-width="80px">
				<el-form-item label="班次名称">
					<el-input v-model="guardForm.name" />
				</el-form-item>
			</el-form>
			<template #footer>
				<el-button @click="handleGuardCancel">取消</el-button>
				<el-button
					type="primary"
					@click="handleGuardSave"
				>
					保存
				</el-button>
			</template>
		</BaseDialog>
		<div class="demo-tip">
			修改名称后点「取消」会先弹确认框；当前内容{{ guardDirty ? '已修改' : '未修改' }}。注意右上角 × 仍会直接关闭，不会走二次确认
		</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessageBox } from 'element-plus'

const visible = ref(false)
const form = ref({ name: '', dept: '' })
const initial = JSON.stringify(form.value)
const isDirty = computed(() => JSON.stringify(form.value) !== initial)

async function handleSave(): Promise<void> {
	await api.saveShift(form.value)
	visible.value = false
}

async function handleCancel(): Promise<void> {
	if (!isDirty.value) {
		visible.value = false
		return
	}
	try {
		await ElMessageBox.confirm('内容尚未保存，确定关闭？', '提示')
		visible.value = false
	} catch {
		// 用户取消，保持弹窗打开
	}
}
</script>

<template>
	<BaseDialog v-model="visible" title="编辑班次" :show-close="false" :show-confirm="false">
		<el-form label-width="80px">
			<el-form-item label="班次名称">
				<el-input v-model="form.name" />
			</el-form-item>
		</el-form>
		<template #footer>
			<el-button @click="handleCancel">取消</el-button>
			<el-button type="primary" @click="handleSave">保存</el-button>
		</template>
	</BaseDialog>
</template>
```

### 3. 全屏查看长内容

`fullscreen` 透传给 `el-dialog`；内容区仍是内置的 `el-scrollbar`，超出窗口高度的部分自动出现滚动条：

<ClientOnly>
	<div class="demo-block">
		<el-button @click="fullVisible = true">查看导入明细</el-button>
		<div style="margin-top: 8px">
			<el-button @click="shuffleFullRows">换一批明细</el-button>
		</div>
		<BaseDialog
			v-model="fullVisible"
			:title="'导入明细（共 ' + fullRows.length + ' 条）'"
			fullscreen
			:show-confirm="false"
			close-text="关闭"
		>
			<el-table :data="fullRows" max-height="100%">
				<el-table-column prop="rowNo" label="行号" width="80" />
				<el-table-column prop="message" label="失败原因" />
			</el-table>
		</BaseDialog>
		<div class="demo-tip">
			全屏弹窗内容区仍是 el-scrollbar；当前演示 {{ fullRows.length }} 条失败明细，「换一批明细」会更新表格数据
		</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref } from 'vue'

const visible = ref(false)
const detailList = ref<{ rowNo: number; message: string }[]>([])
</script>

<template>
	<el-button @click="visible = true">查看导入明细</el-button>
	<BaseDialog v-model="visible" title="导入明细（共 1280 条）" fullscreen :show-confirm="false" close-text="关闭">
		<el-table :data="detailList" max-height="100%">
			<el-table-column prop="rowNo" label="行号" width="80" />
			<el-table-column prop="message" label="失败原因" />
		</el-table>
	</BaseDialog>
</template>
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| modelValue | `boolean` | `false` | v-model：弹窗显隐 |
| title | `string` | `'弹窗'` | 标题文字（可用 `title` 插槽覆盖） |
| fullscreen | `boolean` | `false` | 是否全屏；显式透传给 `el-dialog` |
| showClose | `boolean` | `true` | 是否展示默认「关闭」按钮（只控制底部按钮） |
| showConfirm | `boolean` | `true` | 是否展示默认「确定」按钮 |
| closeText | `string` | `'关闭'` | 默认关闭按钮文案 |
| confirmText | `string` | `'确定'` | 默认确定按钮文案 |
| confirm | `((done: () => void) => void \| Promise<void>) \| null` | `null` | 确定回调；入参为关闭函数，可自行控制关闭时机（如异步保存）。未传时点击确定不关闭 |
| close | `(() => void) \| null` | `null` | 关闭回调：默认关闭按钮 / 右上角关闭 / `confirm` 中调用 `done()` 时触发 |
| maxHeight | `string \| number` | `'500px'` | 存量契约，当前不参与渲染，内容区高度按整体最大高度 `70vh` 自适应 |
| showFullscreen | `boolean` | `true` | 存量契约，当前不参与渲染，保留以兼容原使用方法 |

其余属性通过 `$attrs` 透传给 `el-dialog`，例如 `width`、`class`、`style`、`modal-class` 等；`beforeClose` / `onBeforeClose` 被组件拦截，不会透传（关闭流程由组件统一接管）。组件默认距顶部 `15vh`（`el-dialog` 默认值），透传 `top` 可调整顶部距离；非全屏整体最大高度 `70vh`，`fullscreen` 时为 `100vh`。

## Events

| 事件名            | 参数                 | 说明                                                                |
| ----------------- | -------------------- | ------------------------------------------------------------------- |
| update:modelValue | `(visible: boolean)` | 显隐变化回写；需要 `v-model` 才会真正关闭                           |
| closed            | —                    | 关闭动画结束（命令式弹窗在退场后卸载实例）                          |
| confirm           | —                    | 点击默认「确定」按钮且 `confirm` 回调正常返回后触发                 |
| close             | —                    | 关闭时触发（默认关闭按钮 / 右上角关闭 / `confirm` 中调用 `done()`） |

## Slots

| 插槽名  | 说明                                                    |
| ------- | ------------------------------------------------------- |
| default | 弹窗内容（内置 `el-scrollbar` 滚动容器）                |
| title   | 自定义标题区，替换 `title` 文字（标题栏样式不变）       |
| footer  | 自定义底部操作区；提供后不再渲染默认「关闭 / 确定」按钮 |

## 暴露方法

`defineExpose` 仅暴露一个属性，没有可调用方法：

| 属性 | 类型 | 说明 |
| --- | --- | --- |
| dialogHeight | `string` | 内容区滚动容器最大高度：有底栏时为 `'calc(70vh - 92px)'`，无底栏时为 `'calc(70vh - 40px)'`；全屏以 `100vh` 为基准 |

```vue
<script setup lang="ts">
import { ref } from 'vue'

const visible = ref(false)
const dialogRef = ref<InstanceType<typeof BaseDialog> | null>(null)

function logHeight(): void {
	console.log(dialogRef.value?.dialogHeight) // 'calc(70vh - 92px)'
}
</script>

<template>
	<BaseDialog ref="dialogRef" v-model="visible" title="详情">内容</BaseDialog>
</template>
```

## 行为与状态

**显隐控制**：`el-dialog` 的 `model-value` 直接绑定 `modelValue`，组件本身不维护可见性副本。关闭时 `emit('update:modelValue', false)`，父级不更新则弹窗不会关闭，因此请使用 `v-model`。

**固定的 el-dialog 配置**（无法通过属性覆盖）：

| 配置                    | 值       | 影响                                          |
| ----------------------- | -------- | --------------------------------------------- |
| `destroy-on-close`      | `true`   | 关闭后销毁内容（内部表单状态不保留）          |
| `lock-scroll`           | `true`   | 弹窗打开时锁定 body 滚动                      |
| `append-to-body`        | `true`   | 弹窗节点挂到 `body`，不受父级 `overflow` 影响 |
| `close-on-click-modal`  | `false`  | 点击遮罩不关闭                                |
| `close-on-press-escape` | `false`  | ESC 不关闭                                    |
| `before-close`          | 内部函数 | 右上角关闭统一走 `handleClose`                |

> 右上角的 × 由 `el-dialog` 自身的 `show-close` 控制，组件没有提供开关；`showClose` 只控制底部的「关闭」按钮。

**关闭流程**：`handleClose()` → `emit('update:modelValue', false)` → 调用 `close` 回调 → `emit('close')`；退场动画结束后由 `el-dialog` 触发 `closed`。

**确定流程**：点击确定 → 若 `confirming` 为真直接忽略 → 置 `confirming = true`（按钮 `loading`）→ `await confirm?.(handleClose)` → `emit('confirm')` → `finally` 复位。回调抛错时 `console.error('[BaseDialog] confirm 回调执行失败', error)`，**不触发** `confirm` 事件，弹窗保持打开、按钮恢复可点。未传 `confirm` 时点击确定只触发 `confirm` 事件，不会关闭。

**底栏与高度联动**：`hasFooter = !!($slots.footer || showClose || showConfirm)`，底栏仅在为真时渲染；内容区滚动容器最大高度为 `calc(70vh - 92px)`（有底栏：扣除头部 40px、底栏 52px）或 `calc(70vh - 40px)`（无底栏），全屏时以 `100vh` 为基准。滚动内容上下内边距 20px 由 `el-scrollbar__view` 提供，内容实际可用高度为 `calc(70vh - 132px)`（有底栏）/ `calc(70vh - 80px)`（无底栏）。弹窗整体设置 `max-height: 70vh`（全屏 `100vh`）与纵向 flex 布局，内容超出时在 `el-scrollbar` 内滚动，窗口尺寸变化由 CSS 自动适配。

**样式**：`.el-dialog.BaseDialog`（全局样式 + 双类名提高特异性，避免被引入顺序影响）—— `padding: 0`、`max-height: 70vh`、纵向 flex 布局；标题栏背景 `var(--el-color-primary)`、白字加粗、右侧预留 48px 给关闭按钮；关闭按钮图标白色（含悬停 / 聚焦）；内容区 `padding: 0`、`overflow: hidden`，`el-scrollbar__view` 内边距 `20px`；底栏 `padding: 10px 20px` 并水平居中。

**状态**：只有「确定处理中」一个内部状态（控制 loading 与防重），没有加载骨架、空态；内容区空态请用 [BaseEmpty](./BaseEmpty.md)。

**生命周期**：不再监听窗口 `resize` 或维护窗口高度状态；无定时器，无卸载副作用。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 为什么点「确定」后弹窗没关闭？ | 未传 `confirm` 时组件只触发 `confirm` 事件、不自动关闭；传了 `confirm` 也需要在回调里调用 `done()`（或 `visible = false`） |
| `confirm` 里已经调用了 `done()`，还要再改 `visible` 吗？ | 不需要。`done` 就是 `handleClose`，会回写 v-model、触发 `close` 回调与 `close` 事件 |
| 为什么连点「确定」只执行一次回调？ | 回调返回前 `confirming` 为真，重复点击被忽略，同时按钮显示 `loading`（仅默认确定按钮有 loading） |
| 保存失败时弹窗会自动关掉吗？ | 不会。不调用 `done()` 就不会关闭；回调抛错会被捕获并 `console.error`，弹窗保留、按钮恢复可点 |
| 为什么按 ESC、点击遮罩都关不掉？ | `close-on-press-escape` 与 `close-on-click-modal` 固定为 `false`；关闭请用底部按钮或右上角 × |
| 能隐藏右上角的 × 吗？ | 不支持。`show-close` 会被本组件的 `showClose` prop 消费（只控制底部按钮），× 始终显示 |
| 如何只保留一个关闭按钮 / 完全自定义底部？ | 用 `footer` 插槽接管，或 `:show-close="false" :show-confirm="false"` 让底栏整体不渲染 |
| 弹窗内容太高出现双滚动条怎么办？ | 内容区已是 `el-scrollbar`（整体最大高度 70vh，滚动容器按 `calc(70vh - 92px)` / `calc(70vh - 40px)` 限制，内容可用高度 `calc(70vh - 132px)` / `calc(70vh - 80px)`）；内部再放 `height: 100%` 的 `el-table` 等容器时不要再开一层滚动 |
| 想固定内容区高度，`maxHeight` 为什么无效？ | `maxHeight` 是存量契约，不参与渲染；整体最大高度固定为 70vh（全屏 100vh），需要自定义高度时在默认插槽内自行控制容器 |
| 弹窗默认位置和最大高度是多少？ | 默认距顶部 `15vh`（可透传 `top` 覆盖），非全屏整体最大高度 `70vh`（全屏 `100vh`），内容超出在内容区滚动 |
| 关闭后表单数据为什么丢失了？ | 弹窗使用 `destroy-on-close`，关闭即销毁内容；表单状态请放在父组件的 `ref` / `reactive` 里 |
| 父级直接把 `v-model` 改成 `false` 会触发 `close` 回调吗？ | 不会。只有走内部 `handleClose` 的入口（默认关闭按钮 / 右上角 × / `done()`）才触发 `close` 回调与 `close` 事件；`closed` 在动画结束后仍会照常触发 |
| 弹窗里能用 `vue-router` / Pinia / inject 吗？ | 可以，弹窗在宿主应用内渲染（只是 DOM 挂到 body）；与 `useDialog` 的独立应用不同 |
| 标题很长会怎样？ | 标题区 `flex: 1`，在右侧 48px（关闭按钮占位）之外的宽度内换行，不会被 × 遮挡 |
| 想改标题栏颜色？ | 标题栏使用 `var(--el-color-primary)`，改主题色（`setTheme`）即可整体变化 |

## 相关组件

- [useDialog](../hooks/useDialog.md)：把任意组件挂载到 `BaseDialog` 的命令式弹窗，`options` 中的其余字段即透传给本组件；
- [BaseForm](./BaseForm.md)：schema 驱动的表单，常作为弹窗内容；
- [BaseEmpty](./BaseEmpty.md)：弹窗内容为空时的占位；
- [BaseTitle](./BaseTitle.md)：弹窗内容中需要区块标题时使用。

<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'

const visible = ref(false)
const form = ref({ name: '早班 08:00-17:00', dept: '人力资源部' })

/** 模拟异步保存：完成后再调用 done 关闭弹窗 */
async function handleConfirm(done: () => void) {
	await new Promise((resolve) => setTimeout(resolve, 300))
	done()
}

/** 异步保存 + 防重复提交演示 */
const asyncVisible = ref(false)
const asyncForm = ref({ name: '新增班次 A' })
const asyncConfirmCount = ref(0)

async function handleAsyncConfirm(done: () => void): Promise<void> {
	asyncConfirmCount.value++
	await new Promise((resolve) => setTimeout(resolve, 600))
	ElMessage.success('保存成功')
	done()
}

/** 未保存内容拦截关闭演示 */
const guardVisible = ref(false)
const guardForm = ref({ name: '早班 08:00-17:00' })
const guardInitial = ref(JSON.stringify(guardForm.value))
const guardDirty = computed(() => JSON.stringify(guardForm.value) !== guardInitial.value)

function openGuardDialog(): void {
	guardForm.value = { name: '早班 08:00-17:00' }
	guardInitial.value = JSON.stringify(guardForm.value)
	guardVisible.value = true
}

function handleGuardSave(): void {
	ElMessage.success('已保存')
	guardVisible.value = false
}

async function handleGuardCancel(): Promise<void> {
	if (!guardDirty.value) {
		guardVisible.value = false
		return
	}
	try {
		await ElMessageBox.confirm('内容尚未保存，确定关闭？', '提示')
		guardVisible.value = false
	} catch {
		// 用户取消，保持弹窗打开
	}
}

/** 全屏查看长内容演示 */
const fullVisible = ref(false)
const fullBatch = ref(0)
const fullRows = ref<Array<{ rowNo: number; message: string }>>([])

function buildFullRows(batch: number): Array<{ rowNo: number; message: string }> {
	return Array.from({ length: 30 }, (_, index) => ({
		rowNo: batch * 100 + index + 2,
		message: ['工号不存在', '日期格式错误', '部门编码无效'][index % 3]
	}))
}

function shuffleFullRows(): void {
	fullBatch.value++
	fullRows.value = buildFullRows(fullBatch.value)
}

shuffleFullRows()
</script>
