# BaseDialog 通用弹窗

基于 `el-dialog` 的通用弹窗：支持 v-model 控制显隐、自定义标题 / 底部插槽、内容区内置滚动容器；默认提供「关闭 / 确定」按钮，也可完全接管底部操作。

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
		<el-button type="primary" @click="handleExport">导出失败明细</el-button>
	</template>
</BaseDialog>
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| modelValue | `boolean` | `false` | v-model：弹窗显隐 |
| title | `string` | `'弹窗'` | 标题文字（可用 `title` 插槽覆盖） |
| showClose | `boolean` | `true` | 是否展示默认「关闭」按钮 |
| showConfirm | `boolean` | `true` | 是否展示默认「确定」按钮 |
| closeText | `string` | `'关闭'` | 默认关闭按钮文案 |
| confirmText | `string` | `'确定'` | 默认确定按钮文案 |
| confirm | `(done: () => void) => void \| Promise<void>` | `null` | 确定回调；入参为关闭函数，可自行控制关闭时机（如异步保存）。未传时点击确定不关闭 |
| close | `() => void` | `null` | 关闭回调：点击默认关闭按钮 / 右上角关闭时触发 |
| fullscreen / maxHeight / showFullscreen | — | `true` / `'500px'` / `true` | 存量契约，当前不参与渲染，保留以兼容原使用方法 |

其余属性（如 `width`、`top`）通过 `$attrs` 透传给 `el-dialog`。

## Events

| 事件名            | 参数                 | 说明                          |
| ----------------- | -------------------- | ----------------------------- |
| update:modelValue | `(visible: boolean)` | 显隐变化回写                  |
| confirm           | —                    | 点击默认「确定」按钮          |
| close             | —                    | 关闭（默认按钮 / 右上角关闭） |

## Slots

| 插槽名  | 说明                                     |
| ------- | ---------------------------------------- |
| default | 弹窗内容（内置 `el-scrollbar` 滚动容器） |
| title   | 自定义标题区                             |
| footer  | 自定义底部操作区；提供后不再渲染默认按钮 |

## 暴露属性

| 属性         | 说明                                               |
| ------------ | -------------------------------------------------- |
| dialogHeight | 内容区最大高度（挂载时按窗口高度计算的字符串快照） |

## 注意事项

- 点击遮罩与 ESC 默认不关闭弹窗（`close-on-click-modal` / `close-on-press-escape` 固定为 `false`）；
- 标题栏背景色跟随 `--el-color-primary` 主题变量，关闭按钮自适应为白色；
- 内容区高度按窗口高度自适应（窗口高度 - 头部与底部占位，最小 200px），监听窗口 resize 实时重算；
- 未传 `footer` 插槽且 `showClose` / `showConfirm` 都为 `false` 时不渲染底栏。

<script setup lang="ts">
import { ref } from 'vue'

const visible = ref(false)
const form = ref({ name: '早班 08:00-17:00', dept: '人力资源部' })

/** 模拟异步保存：完成后再调用 done 关闭弹窗 */
async function handleConfirm(done: () => void) {
	await new Promise((resolve) => setTimeout(resolve, 300))
	done()
}
</script>
