# BaseSteps 步骤条

轻量步骤条组件：按 `list` 渲染步骤序号与标题，按 `index` 高亮当前及之前步骤，已完成步骤之间的连接线同步高亮。

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'

const step = ref(1)
const stepList = [{ title: '填写信息' }, { title: '确认信息' }, { title: '提交' }]
</script>

<template>
	<BaseSteps :index="step" :list="stepList" />
</template>
```

## Props

| 属性名 | 类型                                           | 默认值 | 说明                                             |
| ------ | ---------------------------------------------- | ------ | ------------------------------------------------ |
| index  | `number`                                       | `1`    | 当前步骤，**从 1 开始**                          |
| list   | `{ title?: string; [key: string]: unknown }[]` | `[]`   | 步骤列表，`title` 为步骤标题，其余字段透传不渲染 |

## Slots / Events / 暴露方法

无。

## 样式行为

- 步骤序号为斜体加粗数字，步骤均分一行（`justify-content: space-between`）；
- 步骤序号 ≤ `index` 时序号与标题为主色（主题色 `$color-primary`）；
- 已完成步骤（序号 < `index`）右侧连接线高亮，未完成步骤连接线为灰色；
- 组件底部无外边距，需要间距时由父级控制。

## 注意事项

- `index` 变化会自动同步内部高亮，无需手动刷新；
- `index` 超出 `list` 长度时全部高亮；`index` 小于 1 时无高亮；
- 仅用于展示，步骤切换逻辑（上一步 / 下一步）由页面自行控制。
