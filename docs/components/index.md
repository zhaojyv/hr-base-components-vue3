# 组件总览

hr-base-components-vue3 提供 34 个 `Base*` 组件，覆盖后台系统的页面容器、搜索表单、表格、组织树、权限按钮等常见场景。点击组件名进入对应文档（路由：`/components/<组件名>`）。

## 布局与容器

| 组件                          | 说明                                                                        |
| ----------------------------- | --------------------------------------------------------------------------- |
| [BasePage](./BasePage.md)     | 页面容器，统一内边距与纵向弹性布局                                          |
| [BaseAction](./BaseAction.md) | 操作栏容器，白底操作按钮容器                                                |
| [BaseTip](./BaseTip.md)       | 通用提示条，白底加粗文案容器                                                |
| [BaseEmpty](./BaseEmpty.md)   | 空状态组件，基于 `el-empty` 统一空态                                        |
| [BaseBack](./BaseBack.md)     | 返回按钮，调用 `router.go(delta)`                                           |
| [BaseIcon](./BaseIcon.md)     | SVG sprite 图标，支持外部图片链接                                           |
| [BaseCard](./BaseCard.md)     | 卡片容器，白底统一内边距，可选操作区                                        |
| [BaseDialog](./BaseDialog.md) | 通用弹窗，支持标题 / 底部插槽与内容滚动，默认距顶部 15vh、整体最大高度 70vh |
| [BaseText](./BaseText.md)     | 单行滚动文字，内容超宽时自动滚动                                            |
| [BaseTitle](./BaseTitle.md)   | 区块标题栏，色块/图标 + 标题 + 操作区                                       |

## 表单与搜索

| 组件                                    | 说明                                               |
| --------------------------------------- | -------------------------------------------------- |
| [BaseForm](./BaseForm.md)               | schema 驱动的动态表单，内置组件白名单与栅格布局    |
| [BaseTableSearch](./BaseTableSearch.md) | 表格搜索，schema 驱动，内置查询 / 重置 / 展开收起  |
| [BaseSearch](./BaseSearch.md)           | 远程搜索下拉，按 `api` 取选项并内置防抖            |
| [BaseSelect](./BaseSelect.md)           | 下拉选择，支持单选 / 多选与自定义 label/value 字段 |
| [BaseInputNumber](./BaseInputNumber.md) | 数字输入，按精度与 min/max 钳制                    |
| [BaseUnitSearch](./BaseUnitSearch.md)   | 单位选择，适配器取数，支持远程模糊搜索             |

## 表格与数据

| 组件                                    | 说明                                                   |
| --------------------------------------- | ------------------------------------------------------ |
| [BaseTable](./BaseTable.md)             | 自定义表格，`columns` 驱动列渲染，支持分页、多选、空态 |
| [BaseExport](./BaseExport.md)           | 自定义导出，请求导出接口并直接下载文件                 |
| [BaseBatchImport](./BaseBatchImport.md) | 批量导入弹框，支持文件校验、模板下载与导入结果统计     |
| [BaseImport](./BaseImport.md)           | 文件导入按钮，选择文件后抛出 `change` 事件             |

## 组织与权限

| 组件                                    | 说明                                                  |
| --------------------------------------- | ----------------------------------------------------- |
| [BaseAuth](./BaseAuth.md)               | 权限按钮，权限树驱动显隐                              |
| [BaseOrgTree](./BaseOrgTree.md)         | 组织架构树，输入框触发器 + 弹窗，首选权限树、自动降级 |
| [BaseCompanyTree](./BaseCompanyTree.md) | 公司组织树选择，公司节点不可选、仅可选部门            |

## 员工查询

| 组件                                                        | 说明                                               |
| ----------------------------------------------------------- | -------------------------------------------------- |
| [BaseFuzzyMatchEmp](./BaseFuzzyMatchEmp.md)                 | 按工号、姓名模糊查询在职员工                       |
| [BaseFuzzyMatchOperateType](./BaseFuzzyMatchOperateType.md) | 按员工类型（操作工 / 职能）模糊查询在职员工        |
| [BaseQueryEmployeeMultiple](./BaseQueryEmployeeMultiple.md) | 员工多选，远程搜索并回传 `staffCode` / `staffName` |

## 业务展示

| 组件 | 说明 |
| --- | --- |
| [BaseSensitive](./BaseSensitive.md) | 敏感信息查看/隐藏切换，支持解密、业务取数与自定义 `detailFn` |
| [BaseSteps](./BaseSteps.md) | 步骤条，`index` 变化时同步高亮 |
| [BaseShiftSelect](./BaseShiftSelect.md) | 班次选择，展示名称与打卡时间，已占用班次禁选 |
| [BaseShiftTimeCell](./BaseShiftTimeCell.md) | 排班班次单元格，展示班次时间段并标记跨天 |
| [BaseTimeRecordCell](./BaseTimeRecordCell.md) | 打卡时间单元格，展示打卡时间段及缺卡、迟到、早退标记 |
| [BaseDetail](./BaseDetail.md) | 详情描述列表，schema 驱动，空数据展示空态 |
| [BaseStatPanel](./BaseStatPanel.md) | 统计面板，按 `items` 拉取并格式化展示统计数值 |
| [BasePreview](./BasePreview.md) | 文件预览，组件式内嵌 DOM 与命令式 BaseDialog 弹窗，覆盖图片 / PDF / Word / Excel / 视频 / iframe |

## 更多

- 安装、按需导入（`unplugin-vue-components` 解析器）、响应结构约定、适配器注入示例见 [GitHub README](https://github.com/zhaojyv/hr-base-components-vue3#readme)。
- 本地演示：`pnpm dev` 启动 playground（端口 9014）。
