# BaseCard 卡片容器

通用卡片容器：白底、统一内边距与卡片间距，顶部可选操作区，内容由默认插槽传入。纯布局组件，不含标题、折叠或点击能力。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<div style="background: #f5f7fa; padding: 10px">
			<BaseCard>
				<template #action>
					<el-button
						type="primary"
						size="small"
					>
						新增
					</el-button>
					<el-button size="small">批量导入</el-button>
				</template>
				<div>2026 年 12 月考勤规则已生效，涉及 3 个部门、128 名员工。</div>
				<div>最后更新：张三（人力资源部） 2026-12-11</div>
			</BaseCard>
			<BaseCard>
				<div>不传 action 插槽时不渲染顶部操作区，仅展示内容。</div>
			</BaseCard>
		</div>
		<div class="demo-tip">卡片白底、内边距 18px，同组最后一张卡片自动去掉底部间距。</div>
	</div>
</ClientOnly>

## 适用场景

- 页面信息分区：规则说明、统计摘要、表单分组；
- 卡片顶部需要一排操作按钮（配合 `action` 插槽）；
- 多个卡片纵向排列，希望最后一张不带多余底部间距；
- 不适合：需要标题栏样式的区块（用 [BaseTitle](./BaseTitle.md) 放进卡片内）、可折叠 / 可拖拽卡片（组件无此能力）。

## 基础用法

```vue
<template>
	<BaseCard>
		<template #action>
			<el-button type="primary" size="small">新增</el-button>
		</template>
		<!-- 卡片内容 -->
	</BaseCard>
</template>
```

## 进阶用法

### 1. 卡片内组合区块标题与内容

`BaseCard` 只负责白底与内边距，需要「色块 + 标题 + 右侧操作」时把 [BaseTitle](./BaseTitle.md) 放进内容区：

<ClientOnly>
	<div class="demo-block">
		<div style="background: #f5f7fa; padding: 10px">
			<BaseCard>
				<BaseTitle title="考勤规则">
					<template #action>
						<el-button
							link
							type="primary"
							:loading="cardRuleLoading"
							@click="refreshCardRule"
						>
							刷新
						</el-button>
					</template>
				</BaseTitle>
				<div>{{ cardRuleText }}</div>
				<div>最后更新：{{ cardRuleUpdatedAt }}</div>
			</BaseCard>
		</div>
		<div class="demo-tip">{{ cardRuleTip }}</div>
	</div>
</ClientOnly>

```vue
<template>
	<BaseCard>
		<BaseTitle title="考勤规则">
			<template #action>
				<el-button link type="primary" @click="reload">刷新</el-button>
			</template>
		</BaseTitle>
		<div>2026 年 12 月考勤规则已生效，涉及 3 个部门、128 名员工。</div>
	</BaseCard>
</template>
```

### 2. 多卡片纵向排列

卡片自带 `margin-bottom: 10px`，父级最后一个子卡片会自动去掉底部间距，直接平铺即可：

<ClientOnly>
	<div class="demo-block">
		<div style="background: #f5f7fa; padding: 10px">
			<div>
				<BaseCard
					v-for="item in cardList"
					:key="item"
				>
					{{ item }}
				</BaseCard>
				<div
					v-if="cardShowExtra"
					style="padding: 8px 0; color: var(--vp-c-text-3)"
				>
					分页 / 占位节点：让最后一张卡片不再是父级 last-child
				</div>
			</div>
			<div style="margin-top: 8px">
				<el-button @click="addCardItem">追加卡片</el-button>
				<el-button @click="resetCardList">重置卡片</el-button>
				<el-button @click="toggleCardExtra">{{ cardShowExtra ? '移除' : '添加' }}尾部节点</el-button>
			</div>
		</div>
		<div class="demo-tip">{{ cardLayoutTip }}</div>
	</div>
</ClientOnly>

```vue
<template>
	<div>
		<BaseCard>基础信息</BaseCard>
		<BaseCard>班次规则</BaseCard>
		<BaseCard>适用范围</BaseCard>
	</div>
</template>
```

### 3. 操作区按需显示

`action` 插槽是条件渲染的：用 `v-if` 控制 `<template #action>` 是否提供，可以避免「无权限时留一块空白操作区」：

<ClientOnly>
	<div class="demo-block">
		<div style="background: #f5f7fa; padding: 10px">
			<BaseCard>
				<template v-if="cardCanEdit" #action>
					<el-button
						type="primary"
						size="small"
						@click="openCardEditor"
					>
						编辑
					</el-button>
				</template>
				<div>考勤规则内容：工作日 9:00 - 18:00，迟到超过 3 次触发提醒。</div>
			</BaseCard>
		</div>
		<div style="margin-top: 8px">
			<el-button @click="toggleCardEdit">
				切换编辑权限（当前{{ cardCanEdit ? '有' : '无' }}）
			</el-button>
		</div>
		<div class="demo-tip">{{ cardEditTip }}</div>
	</div>
</ClientOnly>

```vue
<template>
	<BaseCard>
		<template v-if="canEdit" #action>
			<el-button type="primary" size="small" @click="openEditor">编辑</el-button>
		</template>
		<div>考勤规则内容</div>
	</BaseCard>
</template>
```

## Props

无自定义 props。`class`、`style` 等属性与 `@click` 等原生监听按默认行为落在根节点 `div.BaseCard` 上。

## Events

无自定义事件。`action` 区与内容区的事件由插槽内的元素自行绑定。

## Slots

| 插槽名  | 说明                                   |
| ------- | -------------------------------------- |
| default | 卡片内容                               |
| action  | 顶部操作区（可选；不传时不渲染操作区） |

## 暴露方法

无。组件没有 `defineExpose`。

## 行为与状态

**外观**：背景 `var(--el-bg-color)`（白底，暗色主题自动变深）、`padding: 18px`、`margin-bottom: 10px`，无圆角与阴影。

**间距**：

| 场景             | 规则                                                              |
| ---------------- | ----------------------------------------------------------------- |
| 卡片之间         | 根节点 `margin-bottom: 10px`                                      |
| 同组最后一张     | `&:last-child { margin-bottom: 0 }`，仅当它是父级的最后一个子元素 |
| 操作区与内容之间 | `.cardAction` 自带 `margin-bottom: 10px`                          |

**操作区条件渲染**：内部判断 `$slots.action`，未提供该插槽时完全不渲染 `.cardAction` 节点；提供了插槽（哪怕内容为空）就会渲染出一个带 `10px` 下边距的空节点。

**内容样式**：组件不修改内容区表单、表格的默认样式，留白与宽度由宿主自行控制。

**状态**：没有加载、禁用、空态、折叠状态，也没有点击反馈（需要点击请监听根节点 `@click`）。

**生命周期**：无副作用，不注册监听与定时器。

## 常见问题（FAQ）

| 问题 | 结论 |
| --- | --- |
| 为什么最后一张卡片底部还有间距？ | `&:last-child` 只在卡片是父级最后一个子元素时生效；卡片后面还有分页、占位、其他节点时，`margin-bottom: 10px` 会保留，需要宿主自行覆盖 |
| 为什么传了空的 `action` 插槽还多出一点空白？ | 插槽存在即渲染 `.cardAction`（带 `margin-bottom: 10px`）；用 `v-if` 控制插槽本身是否提供（见「进阶用法 3」） |
| 卡片背景在暗色主题下会变吗？ | 会，背景使用 `var(--el-bg-color)`，跟随 Element Plus 主题变量 |
| 卡片内的表格横向溢出怎么办？ | 卡片有 `18px` 内边距且不裁剪溢出内容，宽表格会撑破卡片；给内容区加 `overflow: auto` 或换用 `BasePage` 的 `.BaseTable` 布局 |
| 卡片能点击 / 折叠 / 拖拽吗？ | 都不支持，组件只提供白底与内边距；需要点击给根节点加 `@click`，折叠自己用 `v-show` 包内容 |
| 卡片之间的 `10px` 间距能改吗？ | 根节点样式为 scoped，宿主同名类特异性不足；需要更高特异性或 `!important` 覆盖 |
| 卡片里需要标题栏必须用 BaseTitle 吗？ | 不是必须的，也可以用原生 `h3`；只是 `BaseTitle` 自带色块、主色和右侧操作区，视觉更统一 |

## 相关组件

- [BaseTitle](./BaseTitle.md)：卡片内的区块标题与右侧操作区；
- [BaseAction](./BaseAction.md)：卡片外的页面级操作栏（自带白底，通常不与卡片嵌套）；
- [BasePage](./BasePage.md)：卡片所在的页面容器；
- [BaseTable](./BaseTable.md)：需要表格布局时优先用 BasePage + `.BaseTable`，而不是卡片。

<script setup lang="ts">
import { computed, ref } from 'vue'

/** 进阶 1：卡片内组合区块标题与内容 */
const cardRuleCount = ref(0)
const cardRuleLoading = ref(false)
const cardRuleUpdatedAt = ref('2026-12-11 10:00')
const cardRuleText = computed(
	() => `2026 年 12 月考勤规则已生效，涉及 ${3 + cardRuleCount.value} 个部门、${128 + cardRuleCount.value * 2} 名员工。`
)
const cardRuleTip = ref('点击右上角「刷新」模拟重新拉取规则')

async function refreshCardRule(): Promise<void> {
	cardRuleLoading.value = true
	cardRuleTip.value = '正在刷新规则…'
	await new Promise((resolve) => setTimeout(resolve, 300))
	cardRuleCount.value += 1
	cardRuleUpdatedAt.value = `2026-12-11 10:${String(cardRuleCount.value).padStart(2, '0')}`
	cardRuleLoading.value = false
	cardRuleTip.value = `已刷新 ${cardRuleCount.value} 次（BaseTitle 放在卡片内容区，右侧自带操作区）`
}

/** 进阶 2：多卡片纵向排列 */
const cardList = ref(['基础信息', '班次规则', '适用范围'])
let customCardSeq = 0
const cardShowExtra = ref(false)
const cardLayoutTip = computed(
	() =>
		`当前 ${cardList.value.length} 张卡片；${
			cardShowExtra.value
				? '末尾存在占位节点，最后一张卡片保留 10px 底部间距'
				: '最后一张卡片是父级 last-child，底部间距为 0'
		}`
)

function addCardItem(): void {
	cardList.value.push(`自定义卡片 ${++customCardSeq}`)
}

function resetCardList(): void {
	cardList.value = ['基础信息', '班次规则', '适用范围']
	customCardSeq = 0
	cardShowExtra.value = false
}

function toggleCardExtra(): void {
	cardShowExtra.value = !cardShowExtra.value
}

/** 进阶 3：操作区按需显示 */
const cardCanEdit = ref(true)
const cardEditTip = ref('有权限时渲染 action 操作区；关闭后整块不渲染，不会留下空白')

function toggleCardEdit(): void {
	cardCanEdit.value = !cardCanEdit.value
	cardEditTip.value = cardCanEdit.value
		? '已提供 action 插槽，顶部出现「编辑」按钮'
		: '已移除 action 插槽，卡片顶部不再渲染操作区'
}

function openCardEditor(): void {
	cardEditTip.value = '点击了编辑按钮（模拟打开编辑器）'
}
</script>
