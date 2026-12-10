# base-components-vue3

Vue 3 + Element Plus 的通用基础组件库，提供 24 个 `Base*` 组件，用于统一后台系统的页面容器、搜索表单、表格、组织树、权限按钮等常见场景。

组件库不包含任何业务接口、Pinia store 或权限数据：组织树、解密、模糊查询、权限判定等业务能力统一通过**适配器（adapters）**由宿主项目注入，因此可以被多个项目复用。

## 特性

- **Vue 3 + Element Plus**：全部组件为 `script setup` + TypeScript 实现，模板、样式与 Element Plus 2.x 对齐。
- **插件式注册 + 具名导出**：`app.use(BaseComponentsVue3)` 全局注册 24 个组件，也可 `import { BaseTable } from 'base-components-vue3'` 具名使用。
- **适配器注入解耦**：9 个适配器键覆盖组织树 / 公司树 / 解密 / 敏感字段 / 员工模糊查询 / 权限判定，库内不写死接口地址与数据结构之外的宿主依赖。
- **未注入时安全降级**：缺失适配器只打印 `console.warn` 并展示空数据或隐藏内容，不抛错、不阻塞页面渲染。
- **内置常见业务态**：表格分页与空态、请求加载态、远程查询防抖与请求序号防乱序、组件卸载时清理防抖定时器等。

## 安装

从 GitHub 安装：

```bash
npm install git+https://github.com/zhaojyv/base-components-vue3.git
```

通过 git 安装时会触发仓库声明的 `prepare` 脚本（即 `npm run build`）自动构建 `dist/`，因此首次安装需要下载 devDependencies 并完整构建一次，耗时明显长于普通依赖。构建要求 Node `^20.19.0` 或 `>=22.12.0`（Vite 8 要求），且安装环境可正常安装 devDependencies。pnpm 10+ 默认拦截依赖的构建脚本，需先执行 `pnpm approve-builds` 放行。

若构建脚本被拦截或环境无法联网安装 devDependencies，可改为 clone 后本地构建，再以本地路径安装：

```bash
git clone https://github.com/zhaojyv/base-components-vue3.git
cd base-components-vue3
pnpm install && pnpm build
```

```bash
# 在宿主项目中安装已构建完成的本地仓库
npm install file:<本仓库绝对路径>
```

peer 依赖要求（由宿主项目安装）：

```bash
npm install vue@^3.5 element-plus@^2.14 @element-plus/icons-vue@^2.3
```

peer 依赖已按当前版本收窄（vue `^3.5`、element-plus `^2.14`、icons `^2.3.2`），组件仅在 Vue 3.5 / Element Plus 2.14 组合下验证，更早的版本组合不保证可用。

`dayjs` 是组件库自带依赖（`^1.11.23`），随包安装，宿主无需额外声明。

## 快速开始

```ts
import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import BaseComponentsVue3 from 'base-components-vue3'
import 'base-components-vue3/dist/style.css'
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

注册完成后即可在任意模板中直接使用 `<BaseTable />`、`<BaseForm />`、`<BaseOrgTree />` 等组件。组件库样式只有一个文件 `dist/style.css`，必须引入，否则布局与空态样式会缺失。

## 按需引入

```ts
import { BaseTable, BaseForm } from 'base-components-vue3'
```

说明：当前为**静态注册表**设计（`src/components/index.ts` 一次性引入全部组件，`install` 遍历注册），因此具名导入同样会把 24 个组件整体打包进产物，无法通过 tree-shaking 减小体积。当前构建产物体积（未压缩字节，括号内为 gzip 后大小）：ES 约 102.6 KB（约 39.8 KB），UMD 约 91.7 KB（约 36.3 KB），样式约 7.1 KB（约 1.7 KB）。后续如需真按需，可开放 `base-components-vue3/components/BaseTable` 这类子路径导出。

## 适配器配置

适配器既可在 `app.use` 时全局注入，也可通过组件的 `adapter` prop 单独覆盖。共 9 个键，均为可选（`Partial<BaseAdapters>`），未注入时按下表安全降级，不抛错：

| 适配器键 | 签名 | 对应组件 | 未注入时行为 |
| --- | --- | --- | --- |
| `getUserOrgTree` | `(params?: { systemCode?: string }) => Promise<响应>` | BaseOrgTree、BaseTreeOld（首选接口） | `console.warn` + 继续尝试 `belongOrgTree` 降级；降级也不可用时弹 `ElMessage.warning('获取组织架构数据失败')` 并展示空树 |
| `belongOrgTree` | `() => Promise<响应>` | BaseOrgTree、BaseTreeOld（`getUserOrgTree` 缺失或返回无效树时调用） | `console.warn`，随后弹 `ElMessage.warning('获取组织架构数据失败')` 并展示空树 |
| `getCompanyTree` | `(params?: Record<string, unknown>) => Promise<响应>` | BaseCompanyTree | `console.warn` + 空树 |
| `getDecryContent` | `(params: { content: string }) => Promise<{ data?: unknown }>` | BaseSensitive（传入 `encryption` 时走通用解密） | `console.warn` + 不展示明文 |
| `getSensitiveFields` | `(params: Record<string, unknown>) => Promise<{ status?: number; message?: string; data?: unknown }>` | BaseSensitive（未传 `encryption` / `detailFn` 时按 `params` 取明文） | `console.warn` + 不展示明文 |
| `fuzzyMatch` | `(params: Record<string, unknown>) => Promise<响应>` | BaseFuzzyMatchEmp | `console.warn` + 空选项 |
| `fuzzyMatchOperateType` | `(params: Record<string, unknown>) => Promise<响应>` | BaseFuzzyMatchOperateType | `console.warn` + 空选项 |
| `queryUser` | `(params: Record<string, unknown>) => Promise<响应>` | BaseQueryEmployeeMultiple | `console.warn` + 空选项 |
| `hasPermission` | `({ codes, type, matchType }: HasPermissionOptions) => boolean` | BaseAuth | `console.warn` + 隐藏插槽内容 |

### 响应结构约定

适配器返回接口的原始响应即可，组件按以下字段取值：

- **组织树**（BaseOrgTree / BaseTreeOld）：读取 `res.data[0]` 作为根节点；当 `getUserOrgTree` 未注入、返回空树或仅有 `STATISTICS_ROOT` 节点且无子节点时，回退调用 `belongOrgTree`，降级接口需返回 `{ message: 'success', data }`。
- **公司树**（BaseCompanyTree）：需返回 `{ status: 0, data: { orgTreeDtoList } }`，公司节点会被自动置为不可选，只能选部门。
- **员工模糊查询**：
    - BaseFuzzyMatchEmp 入参为 `{ ...params, keyword }`，读取 `res.data.employeeWorkListRes`，行字段默认 `psncode` / `psnname`（可用 `valueName` / `labelName` 属性覆盖）。
    - BaseFuzzyMatchOperateType 入参为 `{ ...params, keyword, operateType }`（`operateType` 来自组件 `type` 属性，1 操作工、2 职能），响应结构同上。
    - BaseQueryEmployeeMultiple 入参为 `{ keyword }`，读取 `res.data`，行字段为 `staffCode` / `staffName`。
- **敏感信息**：`getDecryContent` 的返回值需包含 `data` 字段（组件按该结构读取）；`getSensitiveFields` 在 `status === 0` 时读取 `data`，否则用 `message` 弹出错误提示。

### 全局注入示例

```ts
import BaseComponentsVue3 from 'base-components-vue3'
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
		queryUser: (params) => api.queryUser(params)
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

### BaseAuth 与权限异步加载

BaseAuth 只负责渲染判定结果：挂载时以及 `permission` / `type` / `matchType` 变化时调用 `hasPermission` 适配器判定。宿主的权限数据通常是异步加载的，加载完成后可通过组件暴露的 `check()` 手动刷新显隐：

```vue
<BaseAuth ref="exportAuthRef" :permission="['attendance:export']" type="1">
	<el-button type="primary">导出</el-button>
</BaseAuth>
```

```ts
const exportAuthRef = ref()

// 权限接口返回后刷新按钮显隐
await permissionStore.loadMenuList()
exportAuthRef.value?.check()
```

`hasPermission` 适配器可直接复用库内导出的权限树匹配工具 `checkPermissionCodes`（匹配规则：`type` 为 1 或 3 时满足任一权限，为 2 时需全部满足；`matchType` 为 `url` 按 `permissionUrl` 匹配，为 `code` 按 `permissionCode` 匹配，且只匹配 `systemCode` 相同的节点）：

```ts
import { checkPermissionCodes, type HasPermissionOptions } from 'base-components-vue3'
import { useUserStore } from '@/stores/user'

app.use(BaseComponentsVue3, {
	adapters: {
		// menuList / systemCode 为宿主权限 store 中的权限树与当前系统标识
		hasPermission: (options: HasPermissionOptions) => {
			const userStore = useUserStore()
			return checkPermissionCodes(userStore.menuList, userStore.systemCode, options)
		}
	}
})
```

## 组件清单

| 组件 | 说明 |
| --- | --- |
| BaseAction | 操作栏容器组件，白底操作按钮容器 |
| BaseAuth | 权限按钮，`hasPermission` 适配器驱动，支持经 `check()` 手动刷新显隐 |
| BaseBatchImport | 批量导入弹框，支持 `limitSize` 大小校验、按 `accept` 声明校验文件类型、模板下载与导入结果统计 |
| BaseCompanyTree | 公司组织树选择，公司节点不可选、仅可选部门 |
| BaseEmpty | 空状态组件，基于 `el-empty` 统一空态样式与描述 |
| BaseExport | 自定义导出组件，请求导出接口并直接下载文件 |
| BaseForm | schema 驱动的动态表单，内置组件白名单与栅格布局 |
| BaseFuzzyMatchEmp | 按工号、姓名模糊查询在职员工 |
| BaseFuzzyMatchOperateType | 按员工类型（操作工 / 职能）工号、姓名模糊查询在职员工 |
| BaseInputNumber | 数字输入组件，输入时按精度与 min/max 钳制 |
| BaseOrgTree | 组织架构树，内置输入框触发器与弹窗，首选权限树、无效时回退所属单位树 |
| BasePage | 页面容器组件，统一页面内边距与纵向弹性布局 |
| BaseQueryEmployeeMultiple | 员工多选组件，远程搜索并回传 `staffCode` / `staffName` |
| BaseSearch | 远程搜索下拉组件，按 `api` 取选项并内置防抖 |
| BaseSelect | 下拉组件，支持单选 / 多选与自定义 label/value 字段 |
| BaseSensitive | 敏感信息查看/隐藏切换，支持通用解密、业务取数接口与自定义 `detailFn` |
| BaseShiftSelect | 通用班次选择组件，展示班次名称与打卡时间，已占用班次置灰禁选 |
| BaseShiftTimeCell | 排班班次单元格，展示班次时间段并标记跨天 |
| BaseSteps | 步骤条组件，`index` 变化时同步高亮步骤 |
| BaseTable | 自定义表格，`columns` 驱动列渲染，支持 `api` 分页、多选、空态 |
| BaseTableSearch | 表格搜索组件，schema 驱动搜索项，内置查询 / 重置 / 展开收起 |
| BaseTimeRecordCell | 打卡时间单元格，展示打卡时间段及缺卡、迟到、早退标记 |
| BaseTip | 通用提示条，白底加粗文案容器，内容由默认插槽传入 |
| BaseTreeOld | 组织架构树旧版，API 加载、纯弹窗无输入框触发器 |

> 注：BaseSearch 需配合 `v-model` 使用（选中值由 `modelValue` 单向驱动）。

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
5. BaseAuth（未注入 `hasPermission`）：按钮应隐藏，控制台输出 `console.warn`。
6. BaseAuth（组件级 `adapter` 注入 `hasPermission`）：按钮应显示。

其他可用脚本：`pnpm build`（类型检查 + 构建）、`pnpm typecheck`（仅类型检查）、`pnpm format`（Prettier 格式化）。

## 技术说明

构建产物位于 `dist/`：

| 文件 | 说明 |
| --- | --- |
| `base-components-vue3.js` | ES Module 产物，对应 `package.json` 的 `module` / `exports.import` |
| `base-components-vue3.umd.cjs` | UMD 产物，对应 `main` / `exports.require`，全局变量名 `BaseComponentsVue3` |
| `style.css` | 全量样式，对应 `style` 字段与 `exports["./dist/style.css"]` |
| `index.d.ts` | 类型入口；`config.d.ts`（适配器 API）、`components/`、`types/`、`utils/` 为对应的类型声明目录 |

- `vue`、`element-plus`、`@element-plus/icons-vue`、`dayjs` 均为 external，不打入产物，由宿主提供。UMD 形式使用时需先加载这四个全局依赖（全局名分别为 `Vue`、`ElementPlus`、`ElementPlusIconsVue`、`dayjs`），再按 `Vue.createApp(App).use(ElementPlus).use(BaseComponentsVue3)` 注册。
- 组件内的图片资源在构建时内联为 base64（`assetsInlineLimit`），产物中没有散落的静态资源文件。
- `typescript` 以 `npm:@typescript/typescript6` 别名安装：`vue-tsc` 与 `vite-plugin-dts` 依赖 TypeScript 的 JS Compiler API，而 TypeScript 7（原生版）暂不提供该 API（官方计划 7.1 起提供），别名写法即 TypeScript 官方给出的 6/7 并行迁移方式。

## License

MIT
