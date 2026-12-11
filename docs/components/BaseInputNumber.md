# BaseInputNumber 数字输入

基于 `el-input` 的数字输入组件：输入时实时过滤非法字符，按 `precision` 限制小数位，并按 `min` / `max` 钳制取值。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<div class="demo-col">
				<BaseInputNumber v-model="ratio" :precision="2" :min="0" :max="100" placeholder="比例 0 ~ 100" />
			</div>
			<div class="demo-col">
				<BaseInputNumber v-model="count" :precision="0" :min="1" :max="99" placeholder="数量 1 ~ 99" />
			</div>
		</div>
		<div class="demo-tip">比例：{{ ratio || '（空）' }}｜数量：{{ count || '（空）' }}（v-model 回传字符串）</div>
	</div>
</ClientOnly>

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'

const ratio = ref('')
</script>

<template>
	<!-- 默认：0 ~ 1e19，保留 2 位小数 -->
	<BaseInputNumber v-model="ratio" placeholder="请输入比例" />

	<!-- 整数、范围 1 ~ 100 -->
	<BaseInputNumber v-model="ratio" :precision="0" :min="1" :max="100" />
</template>
```

## Props

| 属性名      | 类型               | 默认值                 | 说明                         |
| ----------- | ------------------ | ---------------------- | ---------------------------- |
| modelValue  | `string \| number` | `undefined`            | v-model 绑定值               |
| precision   | `number`           | `2`                    | 小数位数；`0` 表示不允许小数 |
| min         | `number`           | `0`                    | 最小值，输入实时钳制         |
| max         | `number`           | `10000000000000000000` | 最大值，输入实时钳制         |
| placeholder | `string`           | `'请输入'`             | 占位提示                     |

其余属性（如 `disabled`、`size`）通过 `$attrs` 透传给 `el-input`。

## Events

| 事件名            | 参数              | 说明                                 |
| ----------------- | ----------------- | ------------------------------------ |
| update:modelValue | `(value: string)` | 输入并格式化后的值，**始终为字符串** |

## 输入格式化规则

1. 过滤除数字与小数点以外的全部字符；
2. 多个小数点只保留第一个，连续前导 0 收敛为一个（如 `007` → `7`）；
3. 小数位超过 `precision` 时截断；
4. 数值小于 `min` 时立即变为 `min`，大于 `max` 时立即变为 `max`；
5. 空输入保持为空串（`min > 0` 时空输入会被钳制为 `min`）。

## 注意事项

- 组件继承 `el-input` 的 `clearable`（固定开启）与 `inputmode="numeric"`，宽度固定 `100%`；
- v-model 回传字符串，做接口传参或数值计算前请自行 `Number()` 转换；
- 钳制为「输入实时」行为：先输入再修改 `min` / `max` 不会回改已输入值，只影响后续输入。

<script setup lang="ts">
import { ref } from 'vue'

const ratio = ref('')
const count = ref('')
</script>
