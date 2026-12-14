# BaseUnitSearch 单位选择

单位下拉选择：通过 `v-model:unitPk` 回传业务主键，选中单位时通过 `change` 返回适配器原始行（含 `unitPk` / `unitName` 及额外业务字段；清空不触发，清空通过 `update:unitPk` 空串感知），选中名称仍由组件内部维护用于回显；默认一次性查询全部单位并本地过滤，`isFuzzySearch` 开启后走远程模糊搜索。数据通过适配器 `searchUnit` 注入，不直接依赖项目接口。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<BaseUnitSearch
			v-model:unit-pk="unitPk"
			placeholder="请选择单位（演示数据：杭州 / 上海 / 北京转运中心）"
			@change="handleUnitChange"
		/>
		<div class="demo-tip">当前单位主键：{{ unitPk || '（未选择）' }}；change 对象：{{ unitTip }}</div>
	</div>
</ClientOnly>

## 适用场景

- 查询区 / 表单的单位筛选：只需要提交 `unitPk`，名称由组件回显；
- 单位数量不多、希望一次拉取后本地过滤：默认模式，多实例共享全量缓存；
- 单位数量大或需要按名称模糊查询：`isFuzzySearch` 开启远程搜索；
- 数据权限会随租户 / 组织切换：配合 `clearUnitsCache()` 清理全量缓存。

## 基础用法

全局注入适配器后直接使用（推荐，文档站即此方式）：

```ts
// main.ts
import BaseComponentsVue3 from 'hr-base-components-vue3'
import * as api from '@/api/base'

app.use(BaseComponentsVue3, {
	adapters: {
		// 适配器入参为关键字，空串表示查全部
		searchUnit: (keyword) => api.searchUnit(keyword)
	}
})
```

```vue
<script setup lang="ts">
import { ref } from 'vue'

const unitPk = ref('')
</script>

<template>
	<BaseUnitSearch v-model:unit-pk="unitPk" placeholder="请输入单位名称" />
</template>
```

## 进阶用法

以下用法均提供在线预览，可直接交互。

### 组件级适配器 + 远程模糊搜索

<ClientOnly>
	<div class="demo-block">
		<BaseUnitSearch
			v-model:unit-pk="fuzzyUnitPk"
			:is-fuzzy-search="true"
			:adapter="fuzzyAdapter"
			placeholder="输入 杭 / 上 / 北 / 广 测试远程过滤"
		/>
		<div class="demo-tip">当前单位：{{ fuzzyUnitPk || '（未选择）' }}</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref } from 'vue'
import * as api from '@/api/base'

const unitPk = ref('')

/** 组件级 adapter 优先于全局配置，适合不同接口 / 不同数据权限的场景 */
const adapter = {
	searchUnit: (keyword: string) => api.searchUnit(keyword)
}
</script>

<template>
	<BaseUnitSearch
		v-model:unit-pk="unitPk"
		:is-fuzzy-search="true"
		:adapter="adapter"
		placeholder="输入单位名称搜索"
	/>
</template>
```

### 数据权限切换后清理缓存

<ClientOnly>
	<div class="demo-block">
		<BaseUnitSearch
			ref="cacheUnitRef"
			v-model:unit-pk="cacheUnitPk"
			placeholder="请选择单位"
		/>
		<el-button style="margin-top: 8px" @click="handleClearCache">切换租户并清理缓存</el-button>
		<div class="demo-tip">
			当前单位：{{ cacheUnitPk || '（未选择）' }}{{ cacheTip ? `；${cacheTip}` : '' }}
		</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref } from 'vue'
import * as api from '@/api/base'

const unitRef = ref()
const unitPk = ref('')

/** 切换租户 / 组织后清理全量缓存，避免继续命中旧数据权限的结果 */
async function onTenantChange(tenantId: string): Promise<void> {
	await api.switchTenant(tenantId)
	unitRef.value?.clearUnitsCache()
	// 本地过滤模式下，unitPk 从有值重置为空会触发一次全量重新请求
	unitPk.value = ''
}
</script>

<template>
	<BaseUnitSearch ref="unitRef" v-model:unit-pk="unitPk" placeholder="请选择单位" />
	<el-button @click="onTenantChange('T001')">切换租户并清理缓存</el-button>
</template>
```

### 监听 change 获取选中对象

<ClientOnly>
	<div class="demo-block">
		<BaseUnitSearch
			v-model:unit-pk="changeUnitPk"
			@change="handleChangeUnit"
		/>
		<div class="demo-tip">change 对象：{{ changeUnitTip }}</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref } from 'vue'
import type { UnitOption } from 'hr-base-components-vue3'

const unitPk = ref('')

/** 选中单位：返回适配器原始行（至少含 unitPk / unitName，额外字段原样保留） */
function handleUnitChange(unit: UnitOption): void {
	// 可直接使用单位名称 / 主键
	console.log(unit.unitName, unit.unitPk)
	// 适配器返回的额外字段（如 unitCode）也可按需读取
}
</script>

<template>
	<BaseUnitSearch v-model:unit-pk="unitPk" @change="handleUnitChange" />
</template>
```

清空不会触发 `change`；清空场景监听 `update:unitPk`（空串）或 `v-model` 变化。父级直接修改 `unitPk` 属于受控回显，也不会触发 `change`。

### 与表单 / 搜索区组合

<ClientOnly>
	<div class="demo-block">
		<BaseTableSearch
			v-model="query"
			:schema="querySchema"
			@search="handleQuerySearch"
		>
			<template #unitPk>
				<BaseUnitSearch v-model:unit-pk="query.unitPk" />
			</template>
		</BaseTableSearch>
		<div class="demo-tip">查询参数：{{ queryTip }}</div>
	</div>
</ClientOnly>

```vue
<script setup lang="ts">
import { ref } from 'vue'

const query = ref<Record<string, unknown>>({ unitPk: '' })
const schema = [
	{ component: 'Input', formItemProp: { prop: 'staffName', label: '姓名' } },
	{ component: 'Input', formItemProp: { prop: 'unitPk', label: '单位' }, slot: true }
]
</script>

<template>
	<BaseTableSearch v-model="query" :schema="schema">
		<template #unitPk>
			<BaseUnitSearch v-model:unit-pk="query.unitPk" />
		</template>
	</BaseTableSearch>
</template>
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| unitPk | `string` | `''` | v-model 绑定值：单位链路编号（`v-model:unit-pk`） |
| placeholder | `string` | `'请输入单位名称'` | 占位提示 |
| isFuzzySearch | `boolean` | `false` | 是否启用远程模糊搜索：`false` 时一次性查询全部单位后本地过滤；`true` 时挂载不预拉全量，输入关键字后远程查询 |
| adapter | `Partial<BaseAdapters>` | `null` | 组件级适配器，优先于全局配置；只需提供 `searchUnit` |

其余属性（`disabled`、`size`、`style` 等）作为未声明属性透传到内部 `el-select`。组件固定 `filterable`、`clearable` 与 `width: 100%`；远程模式下额外开启 `remote` 与 `remote-show-suffix`。

## Events

| 事件名 | 参数 | 说明 |
| --- | --- | --- |
| update:unitPk | `(value: string)` | 选中 / 清空单位时回传主键；清空回传空串 |
| change | `(unit: UnitOption)` | 用户选中单位时抛出适配器返回的完整行（至少含 `unitPk` / `unitName`，额外字段原样保留）；清空不触发，清空通过 `update:unitPk` 空串感知 |

## Slots

无。选项由 `displayOptions` 渲染（当前选项列表 + 选中项回显项），不支持自定义选项模板。

## 暴露方法

| 方法            | 说明                                                     |
| --------------- | -------------------------------------------------------- |
| clearUnitsCache | 清空模块级的全量单位缓存与在途请求；下次取全量会重新请求 |

## 行为与状态

### 适配器与请求

- 适配器解析顺序：组件 `adapter.searchUnit` → 全局 `app.use(..., { adapters })` 注入的 `searchUnit`；
- 未注入时：`console.warn` + `ElMessage.warning('未配置单位搜索适配器（searchUnit），单位列表不可用')`，选项保持为空，加载态复位，不抛错；
- 成功判定使用 `isResSuccess`（`status === 0`）；失败时提示适配器返回的 `message`（无则「单位查询失败」），`data` 缺省按空数组；
- 每次加载都会递增请求序号，过期响应（快速输入 / 切换关键字）会被丢弃；
- 适配器返回行会做浅拷贝：`unitPk` / `unitName` 用于展示与回显，其余业务字段原样保留，并随 `change` 返回。

### 选项对象类型

```ts
interface UnitOption {
	unitPk: string
	unitName: string
	[key: string]: unknown
}
```

`UnitOption` 可从包根按类型导入（`import type { UnitOption } from 'hr-base-components-vue3'`）。组件只依赖 `unitPk` / `unitName` 做展示与回显，额外字段不会被裁剪。

### 本地过滤模式（默认）

- 挂载时立即取全量（关键字为空串调用 `searchUnit`）；`el-select` 的 `filterable` 负责本地过滤，不发起额外请求；
- 全量结果按 **`searchUnit` 函数引用**隔离缓存（`WeakMap<函数, 单位列表>`）：不同实例 / 多路由页面注入同一个函数时复用同一次请求；不同函数（不同接口、租户或数据权限）互不串数据；
- 同一函数的并发加载会复用同一个在途 Promise，避免重复请求；
- 空列表不写缓存（如适配器临时返回空），后续仍会重新拉取；函数被回收后缓存随之释放；
- 缓存是模块级的：同一页面内多个 BaseUnitSearch 共享同一份全量数据。

### 远程模糊搜索模式

- `isFuzzySearch: true` 时挂载不发请求；输入关键字后按 **300ms 防抖** 调用 `searchUnit(keyword)`，组件卸载时取消未执行的定时器；选中 / 清空单位时会取消防抖中的待执行搜索；
- 远程结果不写缓存，每次输入都按当前关键字请求；
- 关键字被清空（输入框清空）时丢弃在途搜索并清空当前结果，不会发起全量请求；需要全量请使用本地过滤模式；
- 运行时修改 `isFuzzySearch` 不会自动重新加载（挂载时的模式决定是否预拉全量）；切换模式后请重新挂载或触发一次搜索。

### 回显与清空

- 下拉展示项 = 当前选项列表；当 `unitPk` 有值但选项列表中没有该项时，会在列表头部补一条回显项，名称取内部记录的选中名称，没有记录时以 `unitPk` 本身占位；
- 用户选中时记录名称、回传 `unitPk` 并抛出 `change`（关联对象）；清空时只回传 `unitPk` 空串，不触发 `change`；父级直接修改 `unitPk` 不会触发 `change`；
- 父级把 `unitPk` 从有值重置为空：清除名称记录；本地模式立即重新加载全量（通常命中缓存，刚清理过缓存则会重新请求），远程模式只清空当前结果、不预拉全量；
- 父级直接把 `unitPk` 从 A 改为另一个值 B、且当前选项列表不含 B 时，组件不会自动查询，并会清空旧名称记录，回显降级为显示 B 编码；用户搜索命中 B 或先清空再赋值后才会显示名称；
- 编辑态直接赋值 `unitPk`：在选项命中前只能显示编码本身，这是组件不预加载名称的结果。

### 缓存清理

- `clearUnitsCache()` 会递增缓存代际，并清空**所有已参与过全量加载的 `searchUnit` 函数**对应的缓存与在途请求（`WeakMap` 不可遍历，组件内部记录了函数引用集合）；
- 它只清缓存，不清空当前已展示的选项，也不会自动触发重新请求；需要重新取数时通过重新挂载或让 `unitPk` 从有值重置为空来触发；
- 清理时若有在途全量请求，其响应返回后不会写回缓存（代际不匹配），但仍会正常展示给发起的实例。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 下拉一直是空的，怎么回事？ | 检查是否注入了 `searchUnit`（组件 `adapter` 或全局配置）；远程模式下还需输入关键字才会查询；适配器 `status !== 0` 也会保持空列表 |
| 为什么两个组件实例只发了一次请求？ | 全量结果按 `searchUnit` 函数引用缓存并共享，同一函数只请求一次；这是预期行为 |
| 切换数据权限后为什么还是旧单位？ | 缓存按函数引用命中，函数引用没变就继续复用；请调用 `clearUnitsCache()` 并触发重新取数（重新挂载或重置 `unitPk`） |
| `clearUnitsCache` 清的是当前组件的缓存吗？ | 是模块级缓存：会清空本页所有已参与过全量加载的 `searchUnit` 函数的缓存与在途请求，不只当前实例 |
| 清理缓存后下拉会立即刷新吗？ | 不会。它只清缓存，不自动重新请求；需要重新挂载或让 `unitPk` 从有值变为空来触发 |
| 为什么回显的是单位编码而不是名称？ | 父级直接赋值的 `unitPk` 在选项列表中找不到对应项时，名称未知，只能用编码占位；用户选中或搜索结果命中后才会显示名称 |
| 远程模式下清空关键字会请求接口吗？ | 不会。远程模式只有非空关键字才调用 `searchUnit`；清空关键字会丢弃在途搜索并清空结果 |
| 空列表会被缓存吗？ | 不会。空结果不写缓存，后续仍会重新请求 |
| 运行时切换 `isFuzzySearch` 会重新加载吗？ | 不会。挂载时决定是否预拉全量；切换后请重新挂载或触发一次搜索 |
| 接口失败提示什么？ | 优先提示适配器返回的 `message`，否则提示「单位查询失败」或「单位列表加载失败」 |
| 选项字段必须叫 `unitPk` / `unitName` 吗？ | 展示与回显必须提供 `unitPk` / `unitName`；其余字段可自由保留，会随 `change` 原样返回 |
| 需要单位名称 / 完整对象怎么办？ | 监听 `change`：选中时返回适配器完整行（类型 `UnitOption`，含额外字段）；清空不触发，清空场景监听 `update:unitPk` 或 `v-model` 变为空串 |
| 为什么组件没有 `disabled` 属性也能禁用？ | `disabled` 未声明，会作为未声明属性透传给内部 `el-select`，效果一致 |

## 相关组件

- [BaseForm 动态表单](./BaseForm.md)：把 BaseUnitSearch 放进具名插槽即可作为表单字段；
- [BaseTableSearch 表格搜索](./BaseTableSearch.md)：单位筛选项的常用组合；
- [BaseSelect 下拉选择](./BaseSelect.md)：选项可一次性下发的普通下拉；
- [BaseSearch 远程搜索下拉](./BaseSearch.md)：按 `api` 取选项的通用远程下拉；
- [BaseOrgTree 组织架构树](./BaseOrgTree.md)：按组织树选择单位 / 部门。

<script setup lang="ts">
import { ref, watch } from 'vue'

const unitPk = ref('')
const unitTip = ref('（未选择）')

function handleUnitChange(unit: { unitPk: string; unitName: string }): void {
	unitTip.value = `${unit.unitName}（${unit.unitPk}）`
}

watch(unitPk, (value) => {
	if (!value) unitTip.value = '（未选择）'
})

/** 组件级适配器 + 远程模糊搜索演示 */
const fuzzyUnitPk = ref('')
const fuzzyUnits = [
	{ unitPk: 'F001', unitName: '杭州转运中心', unitCode: 'HZ' },
	{ unitPk: 'F002', unitName: '上海转运中心', unitCode: 'SH' },
	{ unitPk: 'F003', unitName: '北京转运中心', unitCode: 'BJ' },
	{ unitPk: 'F004', unitName: '广州转运中心', unitCode: 'GZ' }
]
const fuzzyAdapter = {
	searchUnit: (keyword: string) =>
		new Promise((resolve) => {
			setTimeout(() => {
				const key = keyword.trim()
				resolve({
					status: 0,
					message: 'success',
					data: fuzzyUnits.filter((item) => !key || item.unitName.includes(key))
				})
			}, 300)
		})
}

/** 缓存清理演示 */
const cacheUnitRef = ref<{ clearUnitsCache: () => void }>()
const cacheUnitPk = ref('')
const cacheTip = ref('')

function handleClearCache(): void {
	cacheUnitRef.value?.clearUnitsCache()
	cacheUnitPk.value = ''
	cacheTip.value = '缓存已清理，unitPk 已重置'
}

watch(cacheUnitPk, (value) => {
	if (value) cacheTip.value = ''
})

/** change 对象演示 */
const changeUnitPk = ref('')
const changeUnitTip = ref('（未选择）')

function handleChangeUnit(unit: UnitOption): void {
	changeUnitTip.value = JSON.stringify(unit)
}

watch(changeUnitPk, (value) => {
	if (!value) changeUnitTip.value = '（未选择）'
})

/** 与表单 / 搜索区组合演示 */
const query = ref({ staffName: '', unitPk: '' })
const querySchema = [
	{ component: 'Input', formItemProp: { prop: 'staffName', label: '姓名' } },
	{ component: 'Input', formItemProp: { prop: 'unitPk', label: '单位' }, slot: true }
]
const queryTip = ref('（未查询）')

function handleQuerySearch(data?: Record<string, unknown>): void {
	queryTip.value = JSON.stringify(data || {})
}
</script>
