# BaseSensitive 敏感信息查看

敏感信息查看 / 隐藏切换：默认展示脱敏文案，点击眼睛图标才按需拉取明文并切换显示。支持三条取数通道（通用解密 / 业务自定义函数 / 适配器参数查询），内置「请求序号 + 脱敏值快照」双重防护，避免表格复用单元格时把上一行的明文串到当前行。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseSensitive
			sensitive-data="138****1234"
			:params="sensitiveParams"
		/>
		<div class="demo-tip">点击眼睛图标查看明文（适配器 getSensitiveFields 已 mock，返回 13800001234）</div>
	</div>
</ClientOnly>

## 适用场景

- 列表 / 详情中展示手机号、身份证、银行卡等脱敏字段，需要用户主动点击后才取明文；
- 明文由后端加密串下发，需要走统一解密接口（适配器 `getDecryContent`）；
- 明文需要按业务规则单独获取（如按工号查手机号、按手机号查身份证），由页面用 `detailFn` 自行实现；
- 表格（含行复用 / 虚拟滚动）中放置该组件，仍要求明文与当前行严格对应。

## 基础用法

传入脱敏值与查询参数，并在宿主注入 `getSensitiveFields` 适配器：

```vue
<BaseSensitive
	:sensitive-data="row.phoneMasked"
	:params="{ bizSource: 'employee', field: 'phone', uniqueId: row.id }"
/>
```

```ts
// main.ts：注入适配器（也可用组件的 adapter prop 单独注入）
app.use(BaseComponentsVue3, {
	adapters: {
		getSensitiveFields: (params) => api.getSensitiveFields(params)
	}
})
```

## 进阶用法

### 1. 加密串走通用解密接口

<ClientOnly>
	<div class="demo-block">
		<BaseSensitive
			:sensitive-data="encDemoRow.masked"
			:encryption="encDemoRow.payload"
			:adapter="encDemoAdapter"
		/>
		<div style="margin-top: 8px">
			<el-button @click="switchEncDemoRow">切换一行脱敏数据</el-button>
		</div>
		<div class="demo-tip">{{ encTip }}（点击眼睛图标调用组件级适配器 getDecryContent，返回与脱敏值匹配的明文）</div>
	</div>
</ClientOnly>

后端只下发密文时，把密文传给 `encryption`，组件调用 `getDecryContent({ content })` 并读取返回值里的 `data` 作为明文（该通道不做 `status` 判定）：

```vue
<BaseSensitive :sensitive-data="row.phoneMasked" :encryption="row.phoneEncrypt" />
```

```ts
app.use(BaseComponentsVue3, {
	adapters: {
		getDecryContent: ({ content }) => api.getDecryContent({ content })
	}
})
```

### 2. 自定义取数函数（优先级高于 params）

<ClientOnly>
	<div class="demo-block">
		<BaseSensitive
			:sensitive-data="detailDemoRow.idCardMasked"
			:params="detailDemoRow.params"
			:detail-fn="detailDemoRow.fetchDetail"
		/>
		<div style="margin-top: 8px">
			<el-button @click="switchDetailDemoRow">切换员工</el-button>
		</div>
		<div class="demo-tip">
			{{ detailDemoTip }}
		</div>
	</div>
</ClientOnly>

`detailFn` 的返回值即明文（组件不再解包 `data`，需要自己取字段）：

```vue
<BaseSensitive
	:sensitive-data="row.idCardMasked"
	:detail-fn="() => api.getIdCard({ staffCode: row.staffCode }).then((res) => res.data)"
/>
```

### 3. 表格单元格 + 4 位分组

<ClientOnly>
	<div class="demo-block">
		<el-table :data="bankDemoRows" border size="small">
			<el-table-column prop="staffName" label="姓名" width="90" />
			<el-table-column label="银行卡号" min-width="170">
				<template #default="{ row }">
					<BaseSensitive
						:sensitive-data="row.bankCardMasked"
						:detail-fn="row.fetchBankCard"
						group-four
					/>
				</template>
			</el-table-column>
		</el-table>
		<div class="demo-tip">点击眼睛查看明文；groupFour 只对展示文本按 4 位分组（行数据为页面局部 mock）</div>
	</div>
</ClientOnly>

放在 `BaseTable` 的同名列插槽中，按行传入脱敏值与取数函数；`groupFour` 让银行卡号按 4 位分组显示：

```vue
<BaseTable :columns="columns" :data="list">
	<template #bankCard="{ row }">
		<BaseSensitive
			:sensitive-data="row.bankCardMasked"
			:detail-fn="() => api.getBankCard(row.id)"
			group-four
		/>
	</template>
</BaseTable>
```

```ts
const columns = [{ label: '银行卡号', prop: 'bankCard', slot: true }]
// 文案分组显示为：6222 0202 0000 1234（分组只影响展示，不改变接口数据）
```

> 列表场景不需要拿组件实例：需要主动触发时（如「全部展开」）通过行内 `ref` 收集实例再调用 `onDetail()`，见下方「暴露方法」。

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| sensitiveData | `string` | `''` | 脱敏显示值（隐藏状态下的展示文案） |
| encryption | `string` | `''` | 加密串；非空时优先走 `getDecryContent` 解密 |
| params | `Record<string, unknown>` | `{}` | `getSensitiveFields` 接口入参（如 `bizSource` / `field` / `uniqueId`） |
| detailFn | `() => Promise<unknown>` | `null` | 自定义取明文函数，传入后优先于 `params`；返回值即明文 |
| groupFour | `boolean` | `false` | 显示文本按 4 位一组空格分隔（如银行卡号），空值仍显示为空 |
| adapter | `Partial<BaseAdapters>` | `null` | 组件级适配器，优先于 `app.use` 注入的全局适配器 |

其余属性（`class`、`style` 等）按默认行为落在组件根节点 `div.BaseSensitive` 上。

## Events

无。组件不向父级抛出事件，取数结果直接反映在展示文案上。

## Slots

无。

## 暴露方法

通过模板 `ref` 获取组件实例后调用（方法名与 Vue 2 版本保持一致）：

| 名称        | 类型                  | 说明                                      |
| ----------- | --------------------- | ----------------------------------------- |
| onDetail    | `() => Promise<void>` | 切换显示 / 隐藏，与点击眼睛图标完全等效   |
| displayText | `string`              | 当前展示文本（只读，随状态与 props 更新） |

```ts
const sensitiveRef = ref()
// 在页面操作后重新取数：先让 sensitiveData 变化触发重置，再调用 onDetail()
await sensitiveRef.value?.onDetail()
```

## 行为与状态

**取数优先级（四分支）**：`onDetail` 依次判断，命中一个分支就不再往下走。

| 顺序 | 条件 | 行为 |
| --- | --- | --- |
| 1 | `encryption` 非空 | 调用适配器 `getDecryContent({ content: encryption })`，取返回值的 `data` 作为明文（不校验 `status`） |
| 2 | `detailFn` 存在 | `await detailFn()`，返回值本身就是明文 |
| 3 | 否则 | 调用适配器 `getSensitiveFields(params)`；按 `isResSuccess` 判定（`!!res && res.status === 0`），取 `data` |
| 4 | 对应适配器未注入 | `getAdapter` 打印 `console.warn` 后直接返回：不请求、不提示、不切换，仍显示脱敏值 |

三个取数分支各自是独立具名函数（`fetchByEncryption` / `fetchByDetailFn` / `fetchByParams`），`onDetail` 只负责分支选择、序号与加载态。`getSensitiveFields` 返回值缺少 `status` 或 `status !== 0` 一律按失败处理（空对象同样失败），提示后不切换明文。

**请求序号与快照**（防止明文串行）：

- 每次取数都递增 `detailRequestSeq`，响应回来时序号不一致就直接丢弃（切换行 / 重复请求后旧响应不会再上屏）；
- 提交明文时记录当时的 `sensitiveData` 为快照，展示明文前要求「快照 === 当前 `sensitiveData`」，不一致时回退展示脱敏值；
- `sensitiveData` 变化（表格换行、重新查询）时重置为脱敏态，清空明文、快照与已拉取标记，并作废在途请求；同时主动复位 `loading`，避免在途请求的 `finally` 因序号不匹配而不再复位、导致单元格永久遮罩。

**加载与重复点击**：

- 请求期间根节点显示 `v-loading` 遮罩（图标缩小为 20px），重复点击被忽略；
- 明文拉取成功后，后续点击只在明文 / 脱敏值之间切换，不再重复请求；
- 明文为空（`null` / `undefined` / `''`）时不切换状态，提示 `未获取到明文数据`，且不会标记为「已拉取」——再次点击会重新请求；
- 请求抛错统一提示 `服务异常, 请稍后!`；`getSensitiveFields` 返回 `status !== 0` 时提示 `res.message || '操作失败'`。

**展示规则**：

- 明文优先（且快照一致时），否则展示 `sensitiveData`；`null` / `undefined` / 空串统一渲染为空；
- `groupFour` 使用 `/(.{4})/g` 每 4 位插一个空格并 `trim()`，只影响展示，不改变接口返回的数据；
- 图标 `browse.png` / `browseOff.png` 随状态切换，`role="button"`、`tabindex="0"`，带 `aria-label`（「查看敏感信息」/「隐藏敏感信息」），支持 Enter 触发。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 三种取数方式怎么选？ | 有密文用 `encryption`；需要业务定制用 `detailFn`；两者都没有时走 `params` + `getSensitiveFields` |
| 点击后没有任何反应？ | 检查对应适配器是否注入（控制台有 `[hr-base-components-vue3] ... 未配置适配器` 警告）；未注入时不请求也不提示 |
| 提示「未获取到明文数据」是什么原因？ | 接口成功但 `data` 为 `null` / `undefined` / 空串；组件保持脱敏展示，避免把文案换成空白 |
| 表格翻页 / 换行后会不会显示上一行的明文？ | 不会。`sensitiveData` 变化会重置状态并作废在途请求，另有脱敏值快照二次校验 |
| `groupFour` 会修改接口返回的数据吗？ | 不会，只对展示文本按 4 位分组 |
| 明文需要按需刷新（如权限变更后）怎么办？ | 让 `sensitiveData` 变化即可触发重置（例如追加一个变化的值或重新查询列表），再点击图标重新取数 |
| 能否在明文态下取新明文？ | 不会自动取：已拉取过明文时点击只做显示 / 隐藏切换；需要重新取数请先让 `sensitiveData` 变化 |

## 相关组件

- [BaseTable](./BaseTable.md)：列表场景下把该组件放进同名列插槽；
- [BaseDetail](./BaseDetail.md)：详情字段需要「点击查看明文」时用同名插槽渲染本组件；
- [BaseStatPanel](./BaseStatPanel.md)：同样依赖适配器取数的统计面板；
- [组件库总览](../index.md#适配器配置)：全局 / 组件级适配器注入方式。

<script setup lang="ts">
import { computed, ref } from 'vue'

/** 业务取数参数：按 employee + phone 字段调用 getSensitiveFields（文档站已 mock） */
const sensitiveParams = { bizSource: 'employee', field: 'phone', uniqueId: 'E001' }

/** 加密串走通用解密接口演示：切换行触发状态重置，可重新点击眼睛取明文 */
const encDemoRows = [
	{ masked: '138****1234', payload: 'enc-demo-13800001234', plain: '13800001234' },
	{ masked: '139****5678', payload: 'enc-demo-13900005678', plain: '13900005678' }
]
const encDemoIndex = ref(0)
const encDemoRow = computed(() => encDemoRows[encDemoIndex.value])
const encDemoAdapter = {
	getDecryContent: ({ content }: { content: string }) => {
		const hit = encDemoRows.find((row) => row.payload === content)
		return new Promise((resolve) => setTimeout(() => resolve({ data: hit?.plain }), 300))
	}
}
const encTip = ref('密文非空时优先走 getDecryContent 通道')

function switchEncDemoRow(): void {
	encDemoIndex.value = (encDemoIndex.value + 1) % encDemoRows.length
	encTip.value = `已切换到 ${encDemoRow.value.masked}，点击眼睛重新解密`
}

/** 自定义取数函数演示：detailFn 优先于 params，返回该员工的身份证明文 */
interface SensitiveDemoRow {
	idCardMasked: string
	params: Record<string, unknown>
	fetchDetail: () => Promise<unknown>
}

const detailDemoRows: SensitiveDemoRow[] = [
	{
		idCardMasked: '3301**********1234',
		params: { bizSource: 'employee', field: 'idCard', uniqueId: 'E001' },
		fetchDetail: () => Promise.resolve('330102199001011234')
	},
	{
		idCardMasked: '3101**********5678',
		params: { bizSource: 'employee', field: 'idCard', uniqueId: 'E002' },
		fetchDetail: () => new Promise((resolve) => setTimeout(() => resolve('310104199202025678'), 400))
	}
]
const detailDemoIndex = ref(0)
const detailDemoRow = computed(() => detailDemoRows[detailDemoIndex.value])
const detailDemoTip = computed(
	() => `当前员工 ${detailDemoRow.value.params.uniqueId}：同时传了 params 与 detailFn，实际走 detailFn 返回明文`
)

function switchDetailDemoRow(): void {
	detailDemoIndex.value = (detailDemoIndex.value + 1) % detailDemoRows.length
}

/** 表格单元格 + 4 位分组演示：行数据为页面局部 mock，detailFn 返回银行卡明文 */
const bankDemoRows = [
	{
		staffName: '张三',
		bankCardMasked: '6222********1234',
		fetchBankCard: () => Promise.resolve('6222020200001234')
	},
	{
		staffName: '李四',
		bankCardMasked: '6217********5678',
		fetchBankCard: () => new Promise((resolve) => setTimeout(() => resolve('6217000011115678'), 400))
	}
]
</script>
