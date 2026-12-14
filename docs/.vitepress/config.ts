/*
 * @Description  : VitePress 文档站配置（每个组件文档对应独立路由 /components/<组件名>）
 */
import { defineConfig } from 'vitepress'
import { createSvgIconsPlugin } from 'vite-plugin-svg-icons'
import { fileURLToPath } from 'node:url'

/** 分类侧边栏：与组件清单分组保持一致 */
const componentSidebar = [
	{
		text: '开始',
		items: [{ text: '组件总览', link: '/components/' }]
	},
	{
		text: '布局与容器',
		items: [
			{ text: 'BasePage 页面容器', link: '/components/BasePage' },
			{ text: 'BaseAction 操作栏容器', link: '/components/BaseAction' },
			{ text: 'BaseTip 通用提示条', link: '/components/BaseTip' },
			{ text: 'BaseEmpty 空状态', link: '/components/BaseEmpty' },
			{ text: 'BaseBack 返回按钮', link: '/components/BaseBack' },
			{ text: 'BaseIcon 图标', link: '/components/BaseIcon' },
			{ text: 'BaseCard 卡片容器', link: '/components/BaseCard' },
			{ text: 'BaseDialog 通用弹窗', link: '/components/BaseDialog' },
			{ text: 'BaseText 滚动文字', link: '/components/BaseText' },
			{ text: 'BaseTitle 区块标题', link: '/components/BaseTitle' }
		]
	},
	{
		text: '表单与搜索',
		items: [
			{ text: 'BaseForm 动态表单', link: '/components/BaseForm' },
			{ text: 'BaseTableSearch 表格搜索', link: '/components/BaseTableSearch' },
			{ text: 'BaseSearch 远程搜索下拉', link: '/components/BaseSearch' },
			{ text: 'BaseSelect 下拉选择', link: '/components/BaseSelect' },
			{ text: 'BaseInputNumber 数字输入', link: '/components/BaseInputNumber' },
			{ text: 'BaseUnitSearch 单位选择', link: '/components/BaseUnitSearch' }
		]
	},
	{
		text: '表格与数据',
		items: [
			{ text: 'BaseTable 自定义表格', link: '/components/BaseTable' },
			{ text: 'BaseExport 自定义导出', link: '/components/BaseExport' },
			{ text: 'BaseBatchImport 批量导入', link: '/components/BaseBatchImport' },
			{ text: 'BaseImport 文件导入', link: '/components/BaseImport' }
		]
	},
	{
		text: '组织与权限',
		items: [
			{ text: 'BaseAuth 权限按钮', link: '/components/BaseAuth' },
			{ text: 'BaseOrgTree 组织架构树', link: '/components/BaseOrgTree' },
			{ text: 'BaseCompanyTree 公司组织树选择', link: '/components/BaseCompanyTree' }
		]
	},
	{
		text: '员工查询',
		items: [
			{ text: 'BaseFuzzyMatchEmp 员工模糊查询', link: '/components/BaseFuzzyMatchEmp' },
			{ text: 'BaseFuzzyMatchOperateType 员工模糊查询（按类型）', link: '/components/BaseFuzzyMatchOperateType' },
			{ text: 'BaseQueryEmployeeMultiple 员工多选', link: '/components/BaseQueryEmployeeMultiple' }
		]
	},
	{
		text: '业务展示',
		items: [
			{ text: 'BaseSensitive 敏感信息查看', link: '/components/BaseSensitive' },
			{ text: 'BaseSteps 步骤条', link: '/components/BaseSteps' },
			{ text: 'BaseShiftSelect 班次选择', link: '/components/BaseShiftSelect' },
			{ text: 'BaseShiftTimeCell 排班班次单元格', link: '/components/BaseShiftTimeCell' },
			{ text: 'BaseTimeRecordCell 打卡时间单元格', link: '/components/BaseTimeRecordCell' },
			{ text: 'BaseDetail 详情描述', link: '/components/BaseDetail' },
			{ text: 'BaseStatPanel 统计面板', link: '/components/BaseStatPanel' },
			{ text: 'BasePreview 文件预览', link: '/components/BasePreview' }
		]
	},
	{
		text: 'Hooks',
		items: [
			{ text: 'Hooks 概述', link: '/hooks/' },
			{ text: 'useDialog 命令式弹窗', link: '/hooks/useDialog' },
			{ text: 'useValidator 表单校验', link: '/hooks/#usevalidator-表单校验' },
			{ text: 'useDebounce 防抖', link: '/hooks/#usedebounce-防抖' },
			{ text: 'useThrottle 节流', link: '/hooks/#usethrottle-节流' }
		]
	}
]

export default defineConfig({
	// GitHub Pages 项目页地址：https://zhaojyv.github.io/hr-base-components-vue3/
	base: '/hr-base-components-vue3/',
	// 站点图标：head 中的绝对路径不会被自动加 base，需手动带项目页前缀（与 base 保持一致）
	head: [['link', { rel: 'icon', type: 'image/svg+xml', href: '/hr-base-components-vue3/logo.svg' }]],
	// 生成 sitemap.xml（GitHub Pages 部署后供搜索引擎收录）
	sitemap: { hostname: 'https://zhaojyv.github.io/hr-base-components-vue3/' },
	vite: {
		plugins: [
			// 文档站同样注入内置图标 sprite，供 BaseIcon 在线预览使用（容器 id 与组件库区分）
			createSvgIconsPlugin({
				iconDirs: [fileURLToPath(new URL('../../src/assets/svg', import.meta.url))],
				symbolId: 'icon-[name]',
				inject: 'body-last',
				customDomId: '__svg__icons__doc_dom__'
			})
		]
	},
	lang: 'zh-CN',
	title: 'hr-base-components-vue3',
	description: 'Vue 3 + Element Plus 通用基础组件库（34 个 Base* 组件）',
	lastUpdated: true,
	themeConfig: {
		logo: '/logo.svg',
		nav: [
			{ text: '组件总览', link: '/components/' },
			{ text: 'Hooks', link: '/hooks/' },
			{ text: 'GitHub', link: 'https://github.com/zhaojyv/hr-base-components-vue3' }
		],
		sidebar: {
			'/components/': componentSidebar,
			'/hooks/': componentSidebar
		},
		outline: { level: [2, 3], label: '本页目录' },
		docFooter: { prev: '上一篇', next: '下一篇' },
		lastUpdated: { text: '最后更新' },
		returnToTopLabel: '回到顶部',
		sidebarMenuLabel: '目录',
		darkModeSwitchLabel: '主题',
		search: { provider: 'local' },
		socialLinks: [{ icon: 'github', link: 'https://github.com/zhaojyv/hr-base-components-vue3' }],
		editLink: {
			pattern: 'https://github.com/zhaojyv/hr-base-components-vue3/edit/main/docs/:path',
			text: '在 GitHub 上编辑此页'
		},
		footer: {
			message: '基于 MIT 许可证发布',
			copyright: 'Copyright © 2026 赵景宇'
		}
	}
})
