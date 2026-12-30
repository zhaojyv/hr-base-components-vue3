# hr-base-components-vue3

Vue 3 + Element Plus 的通用基础组件库，提供 34 个 `Base*` 组件，用于统一后台系统的页面容器、搜索表单、表格、组织树、权限按钮等常见场景。

组件库不包含任何业务接口、Pinia store 或权限数据：组织树、解密、模糊查询等业务能力统一通过**适配器（adapters）**由宿主项目注入；按钮级权限由宿主把权限树传入 `BaseAuth` 完成匹配，因此可以被多个项目复用。

## 特性

- **Vue 3 + Element Plus**：全部组件为 `script setup` + TypeScript 实现，模板、样式与 Element Plus 2.x 对齐。
- **插件式注册 + 具名导出**：`app.use(BaseComponentsVue3)` 全局注册 34 个组件（含 `BasePreview`，同时支持组件式与 `createPreview` 命令式调用，可从主入口或 `hr-base-components-vue3/preview` 导入），也可 `import { BaseTable } from 'hr-base-components-vue3'` 具名使用。
- **按需产物 + 自动导入**：`preserveModules` 构建，每组件独立模块与独立 CSS，具名导入支持 tree-shaking；内置 `unplugin-vue-components` 解析器，模板中直接写 `<BaseXxx>` 即可按需引入。
- **适配器注入解耦**：9 个适配器键覆盖组织树 / 公司树 / 解密 / 敏感字段 / 员工模糊查询 / 单位查询，库内不写死接口地址与数据结构之外的宿主依赖。
- **未注入时安全降级**：缺失适配器只打印 `console.warn` 并展示空数据或隐藏内容，不抛错、不阻塞页面渲染。
- **内置常见业务态**：表格分页与空态、请求加载态、远程查询防抖与请求序号防乱序、组件卸载时清理防抖定时器等。
- **内置 SVG 图标 sprite（可选）**：`import 'hr-base-components-vue3/svg-icons'` 注册 `src/assets/svg` 下 66 个图标（`symbolId: icon-[name]`），配合 `BaseIcon` 使用；不需要时省略，由宿主提供 sprite。

## 安装

从 npm 安装：

```bash
npm install hr-base-components-vue3
```

从 GitHub 安装：

```bash
npm install git+https://github.com/zhaojyv/hr-base-components-vue3.git
```

通过 git 安装时会触发仓库声明的 `prepare` 脚本（即 `npm run build`）自动构建 `dist/`，因此首次安装需要下载 devDependencies 并完整构建一次，耗时明显长于普通依赖。构建要求 Node `^20.19.0` 或 `>=22.12.0`（Vite 8 要求），且安装环境可正常安装 devDependencies。pnpm 10+ 默认拦截依赖的构建脚本，需先执行 `pnpm approve-builds` 放行。

若构建脚本被拦截或环境无法联网安装 devDependencies，可改为 clone 后本地构建，再以本地路径安装：

```bash
git clone https://github.com/zhaojyv/hr-base-components-vue3.git
cd hr-base-components-vue3
pnpm install && pnpm build
```

```bash
# 在宿主项目中安装已构建完成的本地仓库
npm install file:<本仓库绝对路径>
```

peer 依赖要求（由宿主项目安装）：

```bash
npm install vue@^3.5 element-plus@^2.14 @element-plus/icons-vue@^2.3 vue-router@^4
```

peer 依赖已按当前版本收窄（vue `^3.5`、element-plus `^2.14`、icons `^2.3.2`、vue-router `^4`），组件仅在 Vue 3.5 / Element Plus 2.14 组合下验证，更早的版本组合不保证可用。`vue-router` 为必需 peer：主入口的 `BaseBack` 会静态引用它。

预览类库为可选 peer（仅使用 `BasePreview` 预览对应文件类型时需要）：

- `@js-preview/pdf`、`@js-preview/docx`、`@js-preview/excel`、`pdf-vue3`、`xgplayer`：使用 `BasePreview` 对应文件类型预览时按需安装；未使用预览功能的宿主无需安装。

```bash
# 示例：启用 PDF 分页预览与视频预览
npm install pdf-vue3@^2.0 xgplayer@^3.0
```

`dayjs` 是组件库自带依赖（`^1.11.23`），随包安装，宿主无需额外声明。

Excel 预览的数字格式转写库 `ssf` 已随组件库打包进 Excel 预览动态 chunk（`exceljs` 仅作类型引用，运行时复用 `@js-preview/excel` 内置实现）；`.xls` 样式还原使用的 `@e965/xlsx` 也随库按需动态加载，宿主均无需单独安装，也不进入主入口静态依赖图。

## 主题色

默认主题色为 `#9547ec`，`app.use(BaseComponentsVue3)` 安装时自动写入 Element Plus 主色及 light/dark 1-9 衍生变量；可外部定义：

```ts
// 安装时指定
app.use(BaseComponentsVue3, { themeColor: '#1890ff' })

// 运行时切换 / 恢复默认（setTheme 默认 #9547ec）
import { setTheme, DEFAULT_THEME_COLOR } from 'hr-base-components-vue3'
setTheme('#1890ff')
setTheme() // 或 setTheme(DEFAULT_THEME_COLOR)
```

`setTheme` 同时导出 `hexToRgb` / `rgbToHex` / `getLightColor` / `getDarkColor` 颜色工具。

## 快速开始

```ts
import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import BaseComponentsVue3 from 'hr-base-components-vue3'
import 'hr-base-components-vue3/dist/style.css'
import * as api from './api/base'
import App from './App.vue'

createApp(App)
	.use(ElementPlus)
	.use(BaseComponentsVue3, {
		// 可选：注入全局适配器，键与用法见下文「适配器配置」
		adapters: {
			getUserOrgTree: (params) => api.getUserOrgTree(params)
		}
	})
	.mount('#app')
```

注册完成后即可在任意模板中直接使用 `<BaseTable />`、`<BaseForm />`、`<BaseOrgTree />` 等组件。插件全量注册模式需引入整包样式 `hr-base-components-vue3/dist/style.css`（否则布局与空态样式会缺失）；按需/自动导入模式无需引入整包样式，见下节。

## 按需引入与自动导入

构建产物为 ESM 按需结构（`preserveModules`，每组件独立模块 + 独立 CSS），具名导入可被 tree-shaking，只打包实际使用的组件：

```ts
import { BaseTable, BaseForm } from 'hr-base-components-vue3'
```

### 自动导入（unplugin-vue-components）

组件库内置解析器，模板中写 `<BaseXxx>` 即免注册、按需引入，并自动携带组件级样式：

```bash
pnpm add -D unplugin-vue-components
```

```ts
// vite.config.ts
import Components from 'unplugin-vue-components/vite'
import { BaseComponentsVue3Resolver } from 'hr-base-components-vue3/resolver'

export default defineConfig({
	plugins: [
		Components({
			resolvers: [BaseComponentsVue3Resolver()]
		})
	]
})
```

- 组件 JS 已自引用组件级 CSS（`dist/components/<组件名>/index.css`），无论 resolver 自动导入还是显式 import 都会按需带上样式，无需再手动引入 `style.css`
- 若已手动全量引入 `hr-base-components-vue3/dist/style.css`，可 `BaseComponentsVue3Resolver({ importStyle: false })` 避免样式重复
- Element Plus 的 `el-*` 组件仍需宿主自行注册（`app.use(ElementPlus)` 或 `ElementPlusResolver`）；库内组件相互依赖已显式导入，无隐式全局依赖
- 发布产物为纯 ESM（不再提供 UMD），`main` / `module` / `exports` 均指向 `dist/index.js`

## 适配器配置

适配器既可在 `app.use` 时全局注入，也可通过组件的 `adapter` prop 单独覆盖。共 9 个键，均为可选（`Partial<BaseAdapters>`），未注入时按下表安全降级，不抛错：

| 适配器键 | 签名 | 对应组件 | 未注入时行为 |
| --- | --- | --- | --- |
| `getUserOrgTree` | `(params?: { systemCode?: string }) => Promise<响应>` | BaseOrgTree（首选接口） | `console.warn` + 继续尝试 `belongOrgTree` 降级；降级也不可用时弹 `ElMessage.warning('获取组织架构数据失败')` 并展示空树 |
| `belongOrgTree` | `() => Promise<响应>` | BaseOrgTree（`getUserOrgTree` 缺失或返回无效树时调用） | `console.warn`，随后弹 `ElMessage.warning('获取组织架构数据失败')` 并展示空树 |
| `getCompanyTree` | `(params?: Record<string, unknown>) => Promise<响应>` | BaseCompanyTree | `console.warn` + 空树 |
| `getDecryContent` | `(params: { content: string }) => Promise<{ data?: unknown }>` | BaseSensitive（传入 `encryption` 时走通用解密） | `console.warn` + 不展示明文 |
| `getSensitiveFields` | `(params: Record<string, unknown>) => Promise<{ status?: number; message?: string; data?: unknown }>` | BaseSensitive（未传 `encryption` / `detailFn` 时按 `params` 取明文） | `console.warn` + 不展示明文 |
| `fuzzyMatch` | `(params: Record<string, unknown>) => Promise<响应>` | BaseFuzzyMatchEmp | `console.warn` + 空选项 |
| `fuzzyMatchOperateType` | `(params: Record<string, unknown>) => Promise<响应>` | BaseFuzzyMatchOperateType | `console.warn` + 空选项 |
| `queryUser` | `(params: Record<string, unknown>) => Promise<响应>` | BaseQueryEmployeeMultiple | `console.warn` + 空选项 |
| `searchUnit` | `(keyword: string) => Promise<{ status, message, data }>` | BaseUnitSearch | `console.warn` + 空选项 |

### 响应结构约定

适配器返回接口的原始响应即可，组件按以下字段取值：

- **组织树**（BaseOrgTree）：读取 `res.data[0]` 作为根节点；当 `getUserOrgTree` 未注入、返回空树或仅有 `STATISTICS_ROOT` 节点且无子节点时，回退调用 `belongOrgTree`，降级接口需返回 `{ message: 'success', data }`。
- **公司树**（BaseCompanyTree）：需返回 `{ status: 0, data: { orgTreeDtoList } }`，公司节点会被自动置为不可选，只能选部门。
- **员工模糊查询**：
    - BaseFuzzyMatchEmp 入参为 `{ ...params, keyword }`，读取 `res.data.employeeWorkListRes`，行字段默认 `psncode` / `psnname`（可用 `valueName` / `labelName` 属性覆盖）。
    - BaseFuzzyMatchOperateType 入参为 `{ ...params, keyword, operateType }`（`operateType` 来自组件 `type` 属性，1 操作工、2 职能），响应结构同上。
    - BaseQueryEmployeeMultiple 入参为 `{ keyword }`，读取 `res.data`，行字段为 `staffCode` / `staffName`。
- **敏感信息**：`getDecryContent` 的返回值需包含 `data` 字段（组件按该结构读取）；`getSensitiveFields` 在 `status === 0` 时读取 `data`，否则用 `message` 弹出错误提示。

### 全局注入示例

```ts
import BaseComponentsVue3 from 'hr-base-components-vue3'
import * as api from '@/api/base'

app.use(BaseComponentsVue3, {
	adapters: {
		getUserOrgTree: (params) => api.getUserOrgTree(params),
		belongOrgTree: () => api.belongOrgTree(),
		getCompanyTree: () => api.getCompanyTree(),
		getDecryContent: ({ content }) => api.getDecryContent({ content }),
		getSensitiveFields: (params) => api.getSensitiveFields(params),
		fuzzyMatch: (params) => api.fuzzyMatchEmp(params),
		fuzzyMatchOperateType: (params) => api.fuzzyMatchOperateTypeEmp(params),
		queryUser: (params) => api.queryUser(params),
		searchUnit: (keyword) => api.searchUnit(keyword)
	}
})
```

### 组件级覆盖

组件级 `adapter` prop 优先于全局适配器（内部按浅合并，键级别覆盖）：

```vue
<BaseFuzzyMatchEmp
	v-model="emp"
	:params="{ operateType: 1 }"
	:adapter="{ fuzzyMatch: (params) => api.searchEmp(params) }"
/>
```

> **重要**：请通过 `app.use(BaseComponentsVue3, { adapters })` 注入全局适配器。各组件在**首次使用适配器时**经 `computed` 求值并缓存合并结果（`resolveAdapters`），已经求值过的组件不会再感知后续的 `setBaseAdapters` 调用。运行期如需调整，请改用组件 `adapter` prop（会触发重新求值），或让组件重新挂载。

### BaseAuth 权限按钮

BaseAuth 是权限树驱动的显隐容器：宿主把权限树通过 `treeData` 传入，组件内部完成匹配，不依赖任何适配器：

```vue
<BaseAuth
	:permission="['attendance:export']"
	:tree-data="permissionStore.permissionList"
	:system-code="permissionStore.systemCode"
>
	<el-button type="primary">导出</el-button>
</BaseAuth>
```

- `permission`：权限标识列表；`type`：`1` 单个权限 / `2` 多个全部满足 / `3` 多个满足其一（默认 `1`）；`matchType`：`url` 按 `permissionUrl` 匹配（默认）/ `code` 按 `permissionCode` 匹配。
- `treeData`：权限树，匹配时 `children` 始终递归。
- `systemCode`（可选）：权限树混合多系统节点时传入，仅匹配本系统节点；不传则不区分系统。
- 权限树异步加载时无需手动刷新，传入响应式数据后显隐自动更新；`checkPermissionCodes` 同时以工具函数导出，可在组件外复用同一匹配规则。

## 组件清单

每个组件的完整用法示例、Props / Events / Slots、暴露方法与已知注意事项见 `docs/components/` 下的独立文档：

| 组件 | 说明 |
| --- | --- |
| [BaseAction](docs/components/BaseAction.md) | 操作栏容器组件，白底操作按钮容器 |
| [BaseAuth](docs/components/BaseAuth.md) | 权限按钮，传入 `permission`、`type`、`matchType` 与权限树 `treeData`，组件内匹配并控制显隐 |
| [BaseBack](docs/components/BaseBack.md) | 返回按钮，调用 `router.go(delta)` |
| [BaseBatchImport](docs/components/BaseBatchImport.md) | 批量导入弹框，支持 `limitSize` 大小校验、按 `accept` 声明校验文件类型、模板下载与导入结果统计 |
| [BaseCard](docs/components/BaseCard.md) | 卡片容器，白底统一内边距，可选操作区 |
| [BaseCompanyTree](docs/components/BaseCompanyTree.md) | 公司组织树选择，公司节点不可选、仅可选部门 |
| [BaseDetail](docs/components/BaseDetail.md) | 详情描述列表，schema 驱动，空数据展示空态 |
| [BaseDialog](docs/components/BaseDialog.md) | 通用弹窗，支持标题 / 底部插槽与内容滚动，默认距顶部 15vh、整体最大高度 70vh |
| [BaseEmpty](docs/components/BaseEmpty.md) | 空状态组件，基于 `el-empty` 统一空态样式与描述 |
| [BaseExport](docs/components/BaseExport.md) | 自定义导出组件，请求导出接口并直接下载文件 |
| [BaseForm](docs/components/BaseForm.md) | schema 驱动的动态表单，内置组件白名单与栅格布局 |
| [BaseFuzzyMatchEmp](docs/components/BaseFuzzyMatchEmp.md) | 按工号、姓名模糊查询在职员工 |
| [BaseFuzzyMatchOperateType](docs/components/BaseFuzzyMatchOperateType.md) | 按员工类型（操作工 / 职能）工号、姓名模糊查询在职员工 |
| [BaseIcon](docs/components/BaseIcon.md) | SVG sprite 图标，支持外部图片链接 |
| [BaseImport](docs/components/BaseImport.md) | 文件导入按钮，选择文件后抛出 `change` 事件 |
| [BaseInputNumber](docs/components/BaseInputNumber.md) | 数字输入组件，输入时按精度与 min/max 钳制 |
| [BaseOrgTree](docs/components/BaseOrgTree.md) | 组织架构树，内置输入框触发器与弹窗，首选权限树、无效时回退所属单位树 |
| [BasePage](docs/components/BasePage.md) | 页面容器组件，统一页面内边距与纵向弹性布局 |
| [BasePreview](docs/components/BasePreview.md) | 文件预览，组件式内嵌 DOM（ref `open` / `close`）与命令式弹窗（`createPreview`，BaseDialog 包裹），支持图片 / PDF / Word / Excel / 视频 / iframe |
| [BaseQueryEmployeeMultiple](docs/components/BaseQueryEmployeeMultiple.md) | 员工多选组件，远程搜索并回传 `staffCode` / `staffName` |
| [BaseSearch](docs/components/BaseSearch.md) | 远程搜索下拉组件，按 `api` 取选项并内置防抖 |
| [BaseSelect](docs/components/BaseSelect.md) | 下拉组件，支持单选 / 多选与自定义 label/value 字段 |
| [BaseSensitive](docs/components/BaseSensitive.md) | 敏感信息查看/隐藏切换，支持通用解密、业务取数接口与自定义 `detailFn` |
| [BaseShiftSelect](docs/components/BaseShiftSelect.md) | 通用班次选择组件，展示班次名称与打卡时间，已占用班次置灰禁选 |
| [BaseShiftTimeCell](docs/components/BaseShiftTimeCell.md) | 排班班次单元格，展示班次时间段并标记跨天 |
| [BaseStatPanel](docs/components/BaseStatPanel.md) | 统计面板，按 `items` 拉取并格式化展示统计数值 |
| [BaseSteps](docs/components/BaseSteps.md) | 步骤条组件，`index` 变化时同步高亮步骤 |
| [BaseTable](docs/components/BaseTable.md) | 自定义表格，`columns` 驱动列渲染，支持 `api` 分页、多选、空态 |
| [BaseTableSearch](docs/components/BaseTableSearch.md) | 表格搜索组件，schema 驱动搜索项，内置查询 / 重置 / 展开收起 |
| [BaseText](docs/components/BaseText.md) | 单行滚动文字，内容超宽时自动滚动 |
| [BaseTimeRecordCell](docs/components/BaseTimeRecordCell.md) | 打卡时间单元格，展示打卡时间段及缺卡、迟到、早退标记 |
| [BaseTip](docs/components/BaseTip.md) | 通用提示条，白底加粗文案容器，内容由默认插槽传入 |
| [BaseTitle](docs/components/BaseTitle.md) | 区块标题栏，色块/图标 + 标题 + 操作区 |
| [BaseUnitSearch](docs/components/BaseUnitSearch.md) | 单位选择，适配器取数，支持远程模糊搜索 |

> 注：BaseSearch 需配合 `v-model` 使用（选中值由 `modelValue` 单向驱动）。

## Hooks 工具

组件库同时导出通用 hooks，可从包根具名导入：

| Hook | 说明 |
| --- | --- |
| `useDialog` | 命令式弹窗：组件挂载到独立应用、内部生成实例 id、关闭自动卸载；返回 `showDialog` / `createDialog` / `closeDialog` / `closeAllDialog` |
| `useValidator` | Element Plus 兼容的表单校验规则集：必填、数字、手机号、邮箱、身份证、车牌、价格等 |
| `useDebounce` | 防抖：返回 `{ debounce }`，每个包装函数独立计时、带 `cancel`，作用域销毁自动取消 |
| `useThrottle` | 节流：返回 `{ throttle }`，同一时间窗口只执行一次，作用域销毁自动清理定时器 |

```ts
import { useDialog, useValidator, useDebounce, useThrottle } from 'hr-base-components-vue3'
```

完整用法见文档站「Hooks」分组。

## 组件文档站（VitePress）

`docs/` 目录同时是 VitePress 文档源：每个组件对应独立路由（如 `/components/BaseTable`），侧边栏按分类导航，支持本地搜索与上一篇 / 下一篇跳转。组件总览路由为 `/components/`。

在线地址（GitHub Pages，推送 `main` 或手动触发 `Deploy Docs` 工作流后自动构建部署）：https://zhaojyv.github.io/hr-base-components-vue3/

各组件文档页提供「在线预览」区块（BasePreview 的 PDF / Office / 视频依赖较重，需在业务项目中接入）：主题内注册了模拟适配器与 mock 接口（组织树、员工查询、表格分页、统计、导入导出等），无需后端即可直接交互体验组件。

```bash
pnpm docs:dev      # 启动文档站开发服务（http://localhost:5173/hr-base-components-vue3/）
pnpm docs:build    # 构建静态站点到 docs/.vitepress/dist
pnpm docs:preview  # 本地预览构建产物
```

部署说明：`.github/workflows/deploy-docs.yml` 在 `docs/**`、工作流、`package.json`、`pnpm-lock.yaml` 变更推送到 `main` 时触发；首次使用需在仓库 Settings → Pages 将 Source 设为 GitHub Actions（工作流内的 `actions/configure-pages` 会尝试自动启用），私有仓库需套餐支持 Pages。

## 新增组件

创建 `src/components/BaseXxx/index.vue` 后无需手动修改注册表：`src/components/index.ts` 由 `scripts/generate-components-index.mjs` 扫描 `src/components/Base*/index.vue` 自动生成，`dev` / `docs:dev` / `docs:build` / `build` / `typecheck` 前都会执行，也可手动运行 `pnpm gen:components`。`BasePreview`（`src/components/BasePreview/index.vue`）同样参与全局注册；命令式 `createPreview` 与 `PreviewOptions` / `BasePreviewInstance` 类型由主入口和 `preview` 入口共同导出，预览类库保持动态加载，不进入主入口静态依赖图。

## playground 本地开发

```bash
pnpm install
pnpm dev
```

> 注：仓库声明了 `prepare` 脚本（`npm run build`），`pnpm install` 结束时会自动触发一次构建生成 `dist/`；pnpm 10+ 若拦截构建脚本需先执行 `pnpm approve-builds` 放行。

启动后访问 http://localhost:9014 （端口在 `vite.config.ts` 的 `server.port` 固定为 9014）。playground 内置 6 个验证场景：

1. BaseTip：纯通用组件渲染。
2. BaseTable：纯数据模式（`columns` + `data`，不传 `api` 时无分页）。
3. BaseOrgTree：注入模拟的 `getUserOrgTree`，验证组织树加载与 `treeSubmit` 事件。
4. BaseFuzzyMatchEmp：注入模拟的 `fuzzyMatch`，输入关键字触发远程查询。
5. BaseAuth（`treeData` 命中权限）：按钮应显示。
6. BaseAuth（`treeData` 未命中权限）：按钮应隐藏。

其他可用脚本：`pnpm build`（类型检查 + 构建）、`pnpm typecheck`（仅类型检查）、`pnpm format`（Prettier 格式化）。

## 技术说明

构建产物位于 `dist/`（`preserveModules` 按需结构，目录与 `src` 对齐）：

| 文件 | 说明 |
| --- | --- |
| `index.js` | ES Module 入口，对应 `package.json` 的 `main` / `module` / `exports["."]` |
| `resolver.js` | `unplugin-vue-components` 解析器，对应 `exports["./resolver"]` |
| `preview.js` | 文件预览独立入口（`BasePreview` 组件与 `createPreview`），对应 `exports["./preview"]` |
| `svg-icons.js` | 内置 SVG 图标注册入口（副作用模块），对应 `exports["./svg-icons"]` |
| `components/<组件名>/index.js` | 每组件独立模块（`index3.js` 为 SFC 包装层），消费端 tree-shaking 的最小粒度 |
| `components/<组件名>/index.css` | 组件级样式（无样式组件为空文件），供自动导入按需引入 |
| `style.css` | 全量样式（所有组件 CSS 汇总），对应 `style` 字段与 `exports["./dist/style.css"]` |
| `index.d.ts` | 类型入口；`config.d.ts`、`resolver.d.ts`、`components/`、`types/`、`utils/` 为对应的类型声明目录 |

- `vue`、`element-plus`、`@element-plus/icons-vue`、`dayjs`、`vue-router` 以及 BasePreview 的预览类库均为 external，不打入产物，由宿主提供；Excel 预览动态 chunk 内含 `ssf` 与按需动态加载的 `@e965/xlsx`，随组件库产物分发。
- 发布产物为纯 ESM（不再提供 UMD），Node `require()` 依赖 Node 20.19+/22.12+ 的 require(esm) 支持。
- 组件内的图片资源在构建时内联为 base64（`assetsInlineLimit`），产物中没有散落的静态资源文件。
- `typescript` 以 `npm:@typescript/typescript6` 别名安装：`vue-tsc` 与 `vite-plugin-dts` 依赖 TypeScript 的 JS Compiler API，而 TypeScript 7（原生版）暂不提供该 API（官方计划 7.1 起提供），别名写法即 TypeScript 官方给出的 6/7 并行迁移方式。

## License

MIT
