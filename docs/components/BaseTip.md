# BaseTip 通用提示条

白底加粗文案容器，用于页面顶部规则说明、注意事项等提示。纯布局组件，无 Props、事件与暴露方法。

## 在线预览

<ClientOnly>
	<div class="demo-block">
		<div style="background: #f5f7fa; padding: 10px">
			<BaseTip>温馨提示：排班发布后将在次日凌晨生效，请提前确认班次信息。</BaseTip>
			<BaseTip>
				<span>1. 打卡数据以考勤机记录为准；</span>
				<span>2. 异常数据需在当月内处理。</span>
			</BaseTip>
		</div>
		<div class="demo-tip">白底加粗文案容器：单段说明直接写文本，多段说明在插槽内用 span 组织，组件只负责白底与加粗。</div>
	</div>
</ClientOnly>

## 基础用法

```vue
<BaseTip>
	温馨提示：排班发布后将在次日凌晨生效，请提前确认班次信息。
</BaseTip>

<!-- 内容包含多段时用普通标签组织，组件只负责白底与加粗 -->
<BaseTip>
	<span>1. 打卡数据以考勤机记录为准；</span>
	<span>2. 异常数据需在当月内处理。</span>
</BaseTip>
```

## Slots

| 插槽名  | 说明                                 |
| ------- | ------------------------------------ |
| default | 提示内容，插槽内 `span` 同样应用加粗 |

## 样式约定

- 白底，内边距 `10px 16px`，底部外边距 `10px`；
- 文字加粗（`font-weight: bolder`），行高 `20px`；
- `flex` 横向布局、垂直居中，适合放图标 + 文字组合。

## 注意事项

- 组件不解析内容，富文本需由调用方自行组织；
- 需要错误/成功等语义色时，请在插槽内容上自行加 class。
