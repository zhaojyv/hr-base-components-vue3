# BaseSelect 下拉选择

基于 `el-select` 的下拉组件：支持单选 / 多选、自定义 label / value 字段、选项级禁用，选中后额外抛出 `select` 事件（携带选中项对象）。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<div class="demo-col">
				<BaseSelect v-model="status" :options="statusOptions" placeholder="单选：请选择状态" />
			</div>
			<div class="demo-col">
				<BaseSelect
					v-model="statusList"
					:options="statusOptions"
					multiple
					collapse-tags
					:multiple-limit="2"
					placeholder="多选：最多 2 项"
				/>
			</div>
		</div>
		<div class="demo-tip">单选：{{ status || '未选择' }}｜多选：{{ statusList.join('、') || '未选择' }}</div>
	</div>
</ClientOnly>

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'

const status = ref('')
const options = [
	{ label: '在职', value: 1 },
	{ label: '离职', value: 2, disabled: true }
]
</script>

<template>
	<BaseSelect v-model="status" :options="options" placeholder="请选择状态" @select="handleSelect" />
</template>
```

自定义字段名（选项为 `{ dictCode, dictName }` 结构时）：

```vue
<BaseSelect v-model="status" :options="dictList" label-name="dictName" value-name="dictCode" multiple clearable />
```

## Props

| 属性名        | 类型                                   | 默认值     | 说明                                 |
| ------------- | -------------------------------------- | ---------- | ------------------------------------ |
| modelValue    | `string \| boolean \| array \| number` | `''`       | v-model 绑定值                       |
| options       | `Record<string, unknown>[]`            | `[]`       | 选项数据源                           |
| labelName     | `string`                               | `'label'`  | 选项文本字段名                       |
| valueName     | `string`                               | `'value'`  | 选项值字段名                         |
| multiple      | `boolean`                              | `false`    | 是否多选                             |
| collapseTags  | `boolean`                              | `false`    | 多选时是否将选中值按文字形式折叠展示 |
| multipleLimit | `number`                               | `0`        | 多选时最多可选数量，`0` 不限制       |
| disabled      | `boolean`                              | `false`    | 是否禁用整个下拉                     |
| clearable     | `boolean`                              | `true`     | 是否可清空                           |
| filterable    | `boolean`                              | `false`    | 是否可搜索过滤                       |
| placeholder   | `string`                               | `'请选择'` | 占位提示                             |

其余属性（如 `size`）通过 `$attrs` 透传给 `el-select`。选项对象上的 `disabled: true` 会禁用该选项。

## Events

| 事件名 | 参数 | 说明 |
| --- | --- | --- |
| update:modelValue | `(value: unknown)` | v-model 更新，值为选中项的 `valueName` 字段值（多选为数组） |
| select | `(value, selected)` | 选中后触发：`value` 为当前选中值；`selected` 为选中项对象（多选为对象数组，单选未命中时为 `[]`） |

## 注意事项

- 组件宽度固定 `100%`，适合放在表单项或搜索栏中；
- `select` 事件在 `update:modelValue` 之后触发，可用于联动加载下级数据；
- 单选清空时 `value` 为空串或 `undefined`（由 `el-select` change 值决定），`selected` 为 `[]`。

<script setup lang="ts">
import { ref } from 'vue'

const status = ref<string | number>('')
const statusList = ref<Array<string | number>>([])
const statusOptions = [
	{ label: '在职', value: 1 },
	{ label: '离职', value: 2 },
	{ label: '休假', value: 3 },
	{ label: '试用', value: 4 }
]
</script>
