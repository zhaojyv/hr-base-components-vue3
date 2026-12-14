---
layout: home

hero:
    name: hr-base-components-vue3
    text: Vue 3 + Element Plus 通用基础组件库
    tagline: 34 个 Base* 组件，覆盖页面容器、搜索表单、表格、组织树、权限按钮等常见后台场景
    image:
        src: /logo.svg
        alt: hr-base-components-vue3
    actions:
        - theme: brand
          text: 组件总览
          link: /components/
        - theme: alt
          text: GitHub
          link: https://github.com/zhaojyv/hr-base-components-vue3

features:
    - title: 适配器注入解耦
      details: 组织树、解密、员工模糊查询等业务能力由宿主项目通过适配器注入，库内不含业务接口
    - title: 按需产物 + 自动导入
      details: preserveModules 构建，每组件独立模块与样式，内置 unplugin-vue-components 解析器
    - title: 未注入安全降级
      details: 缺失适配器只打印警告并展示空数据或隐藏内容，不抛错、不阻塞页面渲染
---

## 快速开始

```bash
npm install hr-base-components-vue3
```

```ts
import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import BaseComponentsVue3 from 'hr-base-components-vue3'
import 'hr-base-components-vue3/dist/style.css'
import App from './App.vue'

createApp(App)
	.use(ElementPlus)
	.use(BaseComponentsVue3, {
		// 可选：注入全局适配器，键与用法见下方「适配器配置」
		adapters: {}
	})
	.mount('#app')
```

## 主题色

默认主题色为 `#9547ec`：`app.use(BaseComponentsVue3)` 安装时会自动写入 Element Plus 主色及 light/dark 衍生变量。

```ts
// 安装时指定
app.use(BaseComponentsVue3, { themeColor: '#1890ff' })

// 运行时切换 / 恢复默认
import { setTheme } from 'hr-base-components-vue3'
setTheme('#1890ff')
setTheme() // 恢复 #9547ec
```

## 适配器配置

适配器既可在 `app.use` 时全局注入，也可通过组件的 `adapter` prop 单独覆盖。共 9 个键，均为可选，未注入时安全降级：

| 适配器键 | 对应组件 | 未注入时行为 |
| --- | --- | --- |
| `getUserOrgTree` | BaseOrgTree（首选接口） | 警告 + 尝试 `belongOrgTree` 降级；仍不可用则提示并展示空树 |
| `belongOrgTree` | BaseOrgTree（降级接口） | 警告 + 提示并展示空树 |
| `getCompanyTree` | BaseCompanyTree | 警告 + 空树 |
| `getDecryContent` | BaseSensitive（传入 `encryption` 时） | 警告 + 不展示明文 |
| `getSensitiveFields` | BaseSensitive（按 `params` 取明文） | 警告 + 不展示明文 |
| `fuzzyMatch` | BaseFuzzyMatchEmp | 警告 + 空选项 |
| `fuzzyMatchOperateType` | BaseFuzzyMatchOperateType | 警告 + 空选项 |
| `queryUser` | BaseQueryEmployeeMultiple | 警告 + 空选项 |
| `searchUnit` | BaseUnitSearch | 警告 + 空选项 |

完整的安装说明、按需导入、响应结构约定与适配器示例见 [GitHub README](https://github.com/zhaojyv/hr-base-components-vue3#readme)。
