import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import 'element-plus/dist/index.css'
// 注册 src/assets/svg 内置图标 sprite，供 BaseIcon 使用
import 'virtual:svg-icons-register'
import BaseComponentsVue3 from '../src/index'
import App from './App.vue'

createApp(App)
	.use(ElementPlus, { locale: zhCn })
	.use(BaseComponentsVue3, {
		adapters: {
			// 模拟组织树接口：验证 BaseOrgTree 注入
			getUserOrgTree: () =>
				new Promise((resolve) => {
					setTimeout(() => {
						resolve({
							data: [
								{
									orgCode: '1001',
									orgName: '演示总部',
									childList: [
										{ orgCode: '1002', orgName: '研发部' },
										{ orgCode: '1003', orgName: '运营部' }
									]
								}
							]
						})
					}, 200)
				}),
			// 模拟员工模糊匹配：验证 BaseFuzzyMatchEmp 注入（默认取 psncode/psnname 字段）
			fuzzyMatch: (params) =>
				new Promise((resolve) => {
					setTimeout(() => {
						resolve({
							data: {
								employeeWorkListRes: [
									{
										psncode: 'E001',
										psnname: `张三-${(params as { keyword?: string }).keyword || ''}`
									},
									{
										psncode: 'E002',
										psnname: `李四-${(params as { keyword?: string }).keyword || ''}`
									}
								]
							}
						})
					}, 200)
				})
		}
	})
	.mount('#app')
