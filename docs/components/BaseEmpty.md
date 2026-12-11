# BaseEmpty 空状态

基于 `el-empty` 的统一空态组件，使用内置空态图片与统一描述文案。BaseTable 的表体空态即使用本组件。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<div class="demo-row">
			<div class="demo-col">
				<BaseEmpty />
			</div>
			<div class="demo-col">
				<BaseEmpty description="暂无打卡记录" :size="120">
					<el-button type="primary" size="small">去补卡</el-button>
				</BaseEmpty>
			</div>
		</div>
		<div class="demo-tip">左侧为默认空态（暂无数据 / 160px）；右侧自定义描述与图片尺寸，并在空态下方通过默认插槽追加操作按钮。</div>
	</div>
</ClientOnly>

## 基础用法

```vue
<BaseEmpty />

<!-- 自定义描述与图片尺寸 -->
<BaseEmpty description="暂无打卡记录" :size="120" />

<!-- 底部追加操作按钮 -->
<BaseEmpty description="暂无数据">
	<el-button type="primary">去新增</el-button>
</BaseEmpty>

<!-- 需要完全隐藏空态时 -->
<BaseEmpty :is-show-image="false" />
```

## Props

| 属性名      | 类型      | 默认值       | 说明                                      |
| ----------- | --------- | ------------ | ----------------------------------------- |
| size        | `number`  | `160`        | 空态图片尺寸（px）                        |
| description | `string`  | `'暂无数据'` | 空态描述文字                              |
| isShowImage | `boolean` | `true`       | 是否展示空态；为 `false` 时不渲染任何内容 |

## Slots

| 插槽名  | 说明                                              |
| ------- | ------------------------------------------------- |
| default | 空态下方追加内容（如操作按钮），透传给 `el-empty` |

## 注意事项

- 图片为组件内置资源构建时内联，无需宿主传图；
- 样式作用域仅限组件根节点，不会全局覆盖宿主的 `el-empty` 样式。
