# BaseInputNumber 数字输入

基于 `el-input` 的数字输入组件：输入时实时过滤非法字符、按 `precision` 截断小数位；`min` / `max` 在**失焦时**钳制（输入过程不打断，可自由清空与输入中间值）；`min < 0` 时允许输入负号。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<div class="demo-col">
				<BaseInputNumber
					v-model="ratio"
					:precision="2"
					:min="0"
					:max="100"
					placeholder="比例 0 ~ 100"
				/>
			</div>
			<div class="demo-col">
				<BaseInputNumber
					v-model="count"
					:precision="0"
					:min="1"
					:max="99"
					placeholder="数量 1 ~ 99"
				/>
			</div>
			<div class="demo-col">
				<BaseInputNumber
					v-model="offset"
					:precision="0"
					:min="-100"
					:max="100"
					placeholder="偏移 -100 ~ 100（可输负号）"
				/>
			</div>
		</div>
		<div class="demo-tip">
			比例：{{ ratio || '（空）' }}｜数量：{{ count || '（空）' }}｜偏移：{{ offset || '（空）' }}（v-model 回传字符串）
		</div>
	</div>
</ClientOnly>

## 适用场景

- 比例、数量、金额等只允许数字的输入项：直接限制取值范围与小数位，避免提交前再校验；
- 需要「失焦归一」的表单：输入过程不强制纠正，失焦时越界值钳制到 `min` / `max`，清空不受 `min` 限制；
- 允许负数的偏移量 / 差值输入：`min` 传负数即可输入前导负号；
- 作为 [BaseForm](./BaseForm.md) 的 `Number` 字段使用：schema 中配置 `componentProp` 即可。

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue'

const ratio = ref('')
</script>

<template>
	<!-- 默认：0 ~ 安全整数上限（Number.MAX_SAFE_INTEGER），保留 2 位小数 -->
	<BaseInputNumber v-model="ratio" placeholder="请输入比例" />

	<!-- 整数、范围 1 ~ 100 -->
	<BaseInputNumber v-model="ratio" :precision="0" :min="1" :max="100" />

	<!-- 允许负数：min < 0 时保留前导负号 -->
	<BaseInputNumber v-model="ratio" :min="-100" :max="100" placeholder="请输入偏移量" />
</template>
```

## 进阶用法

### 表单提交时转数值

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<div class="demo-col">
				<BaseInputNumber
					v-model="submitForm.ratio"
					:min="0"
					:max="1"
					:precision="2"
					placeholder="0 ~ 1，最多 2 位小数"
				/>
			</div>
			<div class="demo-col">
				<BaseInputNumber
					v-model="submitForm.count"
					:min="1"
					:max="999"
					:precision="0"
					placeholder="1 ~ 999 的整数"
				/>
			</div>
		</div>
		<div style="margin-top: 8px">
			<el-button type="primary" @click="handleSubmitNumber">保存</el-button>
			<el-button @click="submitForm.ratio = ''">清空比例</el-button>
		</div>
		<div class="demo-tip">
			表单值：ratio = {{ submitForm.ratio === '' ? '（空）' : submitForm.ratio }}，count = {{ submitForm.count === '' ? '（空）' : submitForm.count }}；最近提交：{{ submitPayloadTip }}
		</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { reactive } from 'vue'

const form = reactive({ ratio: '', count: '' })

/** v-model 始终是字符串：提交前按需转换，并处理空值 */
async function submit(): Promise<void> {
	await api.save({
		ratio: form.ratio === '' ? undefined : Number(form.ratio),
		count: form.count === '' ? undefined : Number(form.count)
	})
}

/** 主动清空（组件本身也支持 clearable） */
function clearRatio(): void {
	form.ratio = ''
}
</script>

<template>
	<BaseInputNumber v-model="form.ratio" :min="0" :max="1" :precision="2" placeholder="0 ~ 1，最多 2 位小数" />
	<BaseInputNumber v-model="form.count" :min="1" :max="999" :precision="0" placeholder="1 ~ 999 的整数" />
	<el-button @click="submit">保存</el-button>
	<el-button @click="clearRatio">清空比例</el-button>
</template>
```

### 动态禁用与清空

<ClientOnly>
	<div class="demo-block">
		<BaseInputNumber
			v-model="dynamicNumber"
			:disabled="dynamicNumberDisabled"
			:min="0"
			:max="100"
			:precision="1"
			placeholder="请输入 0 ~ 100"
		/>
		<div style="margin-top: 8px">
			<el-switch v-model="dynamicNumberDisabled" active-text="禁用" />
			<el-button @click="dynamicNumber = ''">清空</el-button>
		</div>
		<div class="demo-tip">
			当前值：{{ dynamicNumber === '' ? '（空）' : dynamicNumber }}；状态：{{ dynamicNumberDisabled ? '已禁用' : '可编辑' }}
		</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref } from 'vue'

const value = ref('')
const disabled = ref(false)
</script>

<template>
	<!-- disabled / size / clearable 等未声明属性透传给 el-input -->
	<BaseInputNumber
		v-model="value"
		:disabled="disabled"
		:min="0"
		:max="100"
		:precision="1"
		placeholder="请输入 0 ~ 100"
	/>
	<el-switch v-model="disabled" />
	<span>当前值：{{ value === '' ? '（空）' : value }}</span>
</template>
```

### 负数与前导负号

<ClientOnly>
	<div class="demo-block">
		<BaseInputNumber
			v-model="negativeDiff"
			:min="-100"
			:max="-1"
			:precision="0"
			placeholder="请输入负数"
		/>
		<div style="margin-top: 8px">
			<el-button @click="negativeDiff = '-10'">填入 -10</el-button>
			<el-button @click="negativeDiff = '-66'">填入 -66</el-button>
			<el-button @click="negativeDiff = ''">清空</el-button>
		</div>
		<div class="demo-tip">
			当前值：{{ negativeDiff === '' ? '（空）' : negativeDiff }}；min 为负数时才能输入前导负号，输入 5 这类越界值会在失焦时被钳制为 -1。
		</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref } from 'vue'

/** 允许输入 -100 ~ -1（min < 0 才会保留负号） */
const diff = ref('-10')
</script>

<template>
	<BaseInputNumber v-model="diff" :min="-100" :max="-1" :precision="0" placeholder="请输入负数" />
</template>
```

## Props

| 属性名      | 类型               | 默认值                  | 说明                                                           |
| ----------- | ------------------ | ----------------------- | -------------------------------------------------------------- |
| modelValue  | `string \| number` | `undefined`             | v-model 绑定值；回传始终为字符串                               |
| precision   | `number`           | `2`                     | 小数位数；`0` 表示不允许小数                                   |
| min         | `number`           | `0`                     | 最小值，**失焦时**钳制；为负数时允许输入负号                   |
| max         | `number`           | `Number.MAX_SAFE_INTEGER` | 最大值，**失焦时**钳制；默认取安全整数上限，避免精度丢失     |
| placeholder | `string`           | `'请输入'`              | 占位提示                                                       |

其余属性（`disabled`、`size`、`clearable`、`style` 等）通过 `$attrs` 透传给 `el-input`。组件固定 `type="text"`、`inputmode="numeric"`、`clearable` 与 `width: 100%`，透传同名属性可覆盖。

## Events

| 事件名            | 参数              | 说明                                                                 |
| ----------------- | ----------------- | -------------------------------------------------------------------- |
| update:modelValue | `(value: string)` | 输入并格式化后的值，**始终为字符串**；输入中间态（单独的 `-`、`.`）不外抛，清空时为 `''` |

其余事件（如 `@focus`）通过 `$attrs` 绑定到内部 `el-input`；组件内部已监听 `blur` 做边界归一（归一后如有变化会再抛一次 `update:modelValue`），父级通过 `$attrs` 挂的 `@blur` 仍会同步触发。

## Slots

无。组件不转发 `el-input` 的 `prefix` / `suffix` 等插槽，需要前缀 / 后缀时请在外层包裹或直接使用 `el-input`。

## 暴露方法

无。组件未通过 `defineExpose` 暴露方法或属性。

## 行为与状态

### 输入格式化流水线

每次输入都会按以下顺序处理，然后回写并在值合法时抛出 `update:modelValue`：

1. `min < 0` 时识别首位负号（`trim()` 后以 `-` 开头），其余字符按原规则过滤；
2. 过滤除数字与小数点以外的全部字符（`1e3` → `13`，`12a.3` → `12.3`）；
3. 连续前导 0 收敛，再移除数字前多余的 0（`007` → `7`，`00.5` → `0.5`）；
4. 多个小数点只保留第一个，首位小数点补 0（`.5` → `0.5`）；
5. 小数位超过 `precision` 时**截断**（不做四舍五入）；`precision = 0` 时直接丢弃小数点及小数部分；
6. 负号补回：数字存在时拼成负数；`min < 0` 且只输入 `-` 时保留 `-`，便于继续输入；
7. 仅在「空串或可解析为数字」时回写 v-model：单独输入 `-`、`.` 等中间态保留在输入框，但不外抛，避免父级收到非数字串。

### 失焦归一

失焦时执行一次归一，归一后如有变化会再抛 `update:modelValue`：

- 输入框残留 `-` / `.` 等无法解析的中间态 → 清空为 `''`；
- 数值小于 `min` → 钳制为 `min`；大于 `max` → 钳制为 `max`（按归一时刻的最新 `min` / `max` 计算）；
- 合法且未越界的值原样保留（不会补小数位、不会去掉 `1.` 的末尾小数点）。

### 空值与边界

- 空输入：任何 `min` 配置下都保持空串 `''`（输入过程与失焦均不强制回填 `min`），是否允许为空由表单校验决定；
- 输入 `0` 且 `min = 0` 时保留 `'0'`；
- `max` 默认 `Number.MAX_SAFE_INTEGER`（9007199254740991），避免 1e19 这类超安全整数的边界值产生精度丢失；业务有上限时请显式传 `max`；
- `precision` 为 0 时输入 `1.2` 会得到 `1`（小数部分被丢弃，不是四舍五入）；
- 输入 `1.` 时（`precision > 0`）会保留末尾小数点，便于继续输入小数；失焦不会自动清理。

### 负号与动态边界

- 负号只在 `min < 0` 时可用；`min >= 0` 时负号按非法字符过滤（输入 `-5` 得到 `5`）；
- 负号只识别首位，`1-2` 中的负号会被过滤；
- 只输入 `-` 时不会立即钳制成 `min`，便于继续输入数字；若带着单独的 `-` 失焦，会被清空为 `''`；
- 钳制只在**失焦时**执行：输入过程不打断，允许先输入再纠正；运行中修改 `min` / `max` 会在下一次失焦时按新边界归一；
- `min > max` 属于非法配置，请保证 `min <= max`。

### 回传类型与展示

- v-model 回传固定为字符串，`Number()` 转换请在提交时进行；
- 父级传数字时内部按值展示（不会补小数位），用户再次输入后变为格式化字符串；
- 组件默认 `clearable`，点击清空在任何 `min` 配置下都得到 `''`；
- 宽度固定 `100%`，`inputmode="numeric"` 会在移动端唤起数字键盘（负号输入取决于系统键盘）。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 为什么负数输不进去？ | 只有 `min < 0` 时才允许负号；`min >= 0` 时负号会被当作非法字符过滤 |
| 为什么先输入 `-` 没有立即变化？ | `min < 0` 时会保留单独的 `-` 便于继续输入（此时不外抛 v-model）；继续输入数字后正常回传；带着单独的 `-` 失焦会被清空 |
| 为什么输入 `5`（min 为 10）没有立即变成 `10`？ | 钳制在失焦时执行：输入过程不打断，失焦后越界值才会归一为 `min` / `max` |
| `precision` 为 0 时输入小数点会怎样？ | 小数部分被丢弃，`1.2` 得到 `1`；不会四舍五入 |
| 小数位会四舍五入吗？ | 不会，超出 `precision` 的部分直接截断 |
| 为什么 `007` 变成了 `7`？ | 格式化会收敛前导 0；`0.5` 这类合法小数不受影响 |
| 清空后为什么是空串了？ | 输入与失焦都不再强制回填 `min`，组件允许清空为空值；是否必填由表单校验控制 |
| 为什么 v-model 是字符串不是数字？ | 组件以文本输入实现，保留小数位需要字符串；提交前请自行 `Number()` |
| 修改 `min` / `max` 后已输入值会变化吗？ | 输入过程不受影响；下一次失焦时按最新的 `min` / `max` 归一 |
| 粘贴 `1e3` 会得到什么？ | 非数字字符被过滤，得到 `13`；科学计数法不被支持 |
| 输入 `1.` 为什么不自动去掉小数点？ | `precision > 0` 时保留末尾小数点便于继续输入小数；失焦时合法数值原样保留 |
| `max` 默认是多少？ | `Number.MAX_SAFE_INTEGER`（9007199254740991）；业务有上限时请显式传 `max` |

## 相关组件

- [BaseForm 动态表单](./BaseForm.md)：schema 中 `component: 'Number'` 使用本组件，`componentProp` 配置 `min` / `max` / `precision`；
- [BaseTableSearch 表格搜索](./BaseTableSearch.md)：数值区间搜索项；
- [BaseSelect 下拉选择](./BaseSelect.md)：与数字输入常在同一表单中配合使用。

<script setup lang="ts">
import { reactive, ref } from 'vue'

const ratio = ref('')
const count = ref('')
const offset = ref('')

/** 表单提交时转数值演示 */
const submitForm = reactive({ ratio: '', count: '' })
const submitPayloadTip = ref('（未提交）')

function handleSubmitNumber(): void {
	const payload = {
		ratio: submitForm.ratio === '' ? undefined : Number(submitForm.ratio),
		count: submitForm.count === '' ? undefined : Number(submitForm.count)
	}
	submitPayloadTip.value = `ratio: ${payload.ratio ?? '（undefined）'}，count: ${payload.count ?? '（undefined）'}`
}

/** 动态禁用与清空演示 */
const dynamicNumber = ref('')
const dynamicNumberDisabled = ref(false)

/** 负数与前导负号演示 */
const negativeDiff = ref('-10')
</script>
