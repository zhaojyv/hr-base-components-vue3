# BaseSensitive 敏感信息查看

敏感信息查看/隐藏切换：展示脱敏文案，点击眼睛图标按需拉取明文并切换显示。支持三种取数方式（通用解密 / 业务取数接口 / 自定义函数），带加载态与请求防串行。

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

## 基础用法

```vue
<!-- 方式一：按业务参数取明文（走适配器 getSensitiveFields） -->
<BaseSensitive
	:sensitive-data="row.idCardMasked"
	:params="{ bizSource: 'employee', field: 'idCard', uniqueId: row.id }"
/>

<!-- 方式二：传加密串，走通用解密（适配器 getDecryContent） -->
<BaseSensitive :sensitive-data="row.phoneMasked" :encryption="row.phoneEncrypt" />

<!-- 方式三：自定义取数函数，优先级高于 params -->
<BaseSensitive :sensitive-data="row.bankMasked" :detail-fn="() => api.getBankDetail(row.id)" group-four />
```

## Props

| 属性名 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| sensitiveData | `string` | `''` | 脱敏显示值（隐藏状态下展示） |
| encryption | `string` | `''` | 加密内容；非空时优先走 `getDecryContent` 解密 |
| params | `Record<string, unknown>` | `{}` | `getSensitiveFields` 接口入参（如 `bizSource` / `field` / `uniqueId`） |
| detailFn | `() => Promise<unknown>` | `null` | 自定义取明文函数，传入后优先于 `params` |
| groupFour | `boolean` | `false` | 显示文本按 4 位一组空格分隔（如银行卡号） |
| adapter | `Partial<BaseAdapters>` | `null` | 组件级适配器，优先于全局注入 |

## 取数优先级

1. `encryption` 非空：调用适配器 `getDecryContent({ content })`，读取 `res.data` 作为明文；
2. 否则 `detailFn` 存在：`await detailFn()` 的返回值即明文；
3. 否则调用 `getSensitiveFields(params)`：`status === 0` 时读取 `data` 为明文，否则 `ElMessage.error(message || '操作失败')`；
4. 对应适配器未注入：打印警告，不展示明文。

## 暴露方法 / 属性

| 名称        | 说明                            |
| ----------- | ------------------------------- |
| onDetail    | 切换显示/隐藏（与点击图标等效） |
| displayText | 当前展示文本（computed）        |

## 行为细节

- 首次点击拉取明文；拉取成功后缓存，后续点击只在明文/脱敏值之间切换，不再重复请求；
- 请求期间显示 loading 遮罩，重复点击被忽略；
- `sensitiveData` 变化（如表格换行/重新查询）时：重置为脱敏态、作废在途请求、允许重新取数；
- 图标支持键盘 Enter 触发，并带 `aria-label`；
- 请求异常统一提示「服务异常, 请稍后!」。

## 适配器注入

```ts
app.use(BaseComponentsVue3, {
	adapters: {
		getDecryContent: ({ content }) => api.getDecryContent({ content }),
		getSensitiveFields: (params) => api.getSensitiveFields(params)
	}
})
```

## 注意事项

- 三种方式都不满足时组件仍可渲染脱敏值，但点击不会出明文（仅 console 警告）；
- 列表使用时应把当前行的脱敏值传给 `sensitiveData`，值变化后组件才会重新取数；
- `groupFour` 只影响显示分组，不改变接口返回的明文数据。

<script setup lang="ts">
/** 业务取数参数：按 employee + phone 字段调用 getSensitiveFields（文档站已 mock） */
const sensitiveParams = { bizSource: 'employee', field: 'phone', uniqueId: 'E001' }
</script>
