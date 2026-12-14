/*
 * @Description  : 文档站模拟数据：适配器 mock + 演示接口（组件在线预览使用）
 */
import type { BaseAdapters } from '../../../src/types/adapters'

/** 模拟接口延迟，贴近真实请求 */
function delay<T>(data: T, ms = 200): Promise<T> {
	return new Promise((resolve) => setTimeout(() => resolve(data), ms))
}

const orgTree = {
	orgCode: '1001',
	orgName: '演示总部',
	childList: [
		{
			orgCode: '1002',
			orgName: '研发中心',
			childList: [
				{ orgCode: '10021', orgName: '前端组' },
				{ orgCode: '10022', orgName: '后端组' }
			]
		},
		{ orgCode: '1003', orgName: '运营中心' }
	]
}

const companyTree = [
	{
		pkOrgId: 'C001',
		orgName: '演示集团',
		orgType: 1,
		childList: [
			{
				pkOrgId: 'C002',
				orgName: '杭州分公司',
				orgType: 1,
				childList: [
					{ pkOrgId: 'D001', orgName: '人力资源部', orgType: 2 },
					{ pkOrgId: 'D002', orgName: '财务部', orgType: 2 }
				]
			}
		]
	}
]

const employees = [
	{ psncode: 'E001', psnname: '张三' },
	{ psncode: 'E002', psnname: '李四' },
	{ psncode: 'E003', psnname: '王五' }
]

/** 组件库适配器 mock（app.use 时注入） */
export const mockAdapters: Partial<BaseAdapters> = {
	getUserOrgTree: () => delay({ data: [orgTree] }),
	belongOrgTree: () => delay({ message: 'success', data: orgTree }),
	getCompanyTree: () => delay({ status: 0, data: { orgTreeDtoList: companyTree } }),
	getDecryContent: () => delay({ data: '13800001234' }),
	getSensitiveFields: () => delay({ status: 0, data: '13800001234' }),
	fuzzyMatch: (params) =>
		delay({
			data: { employeeWorkListRes: employees.filter((e) => e.psnname.includes(String(params.keyword || ''))) }
		}),
	fuzzyMatchOperateType: (params) =>
		delay({
			data: { employeeWorkListRes: employees.filter((e) => e.psnname.includes(String(params.keyword || ''))) }
		}),
	queryUser: (params) =>
		delay({
			data: employees
				.filter((e) => e.psnname.includes(String((params.keyword as string) || '')))
				.map((e) => ({ staffCode: e.psncode, staffName: e.psnname }))
		}),
	searchUnit: (keyword: string) => {
		const units = [
			{ unitPk: 'U001', unitName: '杭州转运中心', unitCode: 'HZ', region: '华东' },
			{ unitPk: 'U002', unitName: '上海转运中心', unitCode: 'SH', region: '华东' },
			{ unitPk: 'U003', unitName: '北京转运中心', unitCode: 'BJ', region: '华北' }
		]
		const text = String(keyword || '').trim()
		return delay({
			status: 0,
			data: text ? units.filter((item) => item.unitName.includes(text)) : units
		})
	}
}

/** 表格模拟接口（BaseTable 默认 dataPath=resultData / totalPath=total） */
export function mockTableApi(params: Record<string, unknown> = {}): Promise<unknown> {
	const pageNum = Number(params.pageNum || 1)
	const pageSize = Number(params.pageSize || 20)
	const rows = Array.from({ length: 8 }, (_, index) => ({
		id: index + 1,
		staffCode: `E00${index + 1}`,
		staffName: ['张三', '李四', '王五', '赵六', '钱七', '孙八', '周九', '吴十'][index],
		deptName: ['人力资源部', '研发中心', '运营中心'][index % 3],
		status: index % 4 === 0 ? 0 : 1,
		remark: index === 2 ? '' : '演示数据'
	}))
	return delay({ resultData: rows.slice((pageNum - 1) * pageSize, pageNum * pageSize), total: rows.length })
}

/** 远程搜索模拟接口（BaseSearch 支持 contents / data 两种结构） */
export function mockSearchApi(): Promise<unknown> {
	return delay({
		contents: [
			{ value: 'E001', label: '张三（E001）' },
			{ value: 'E002', label: '李四（E002）' },
			{ value: 'E003', label: '王五（E003）' }
		]
	})
}

/** 统计接口模拟（BaseStatPanel） */
export function mockStatApi(): Promise<unknown> {
	return delay({ status: 0, data: { totalCount: 128, passRate: 93.75, abnormalCount: 7 } })
}

/** 导出接口模拟（返回文本 Blob，触发浏览器下载） */
export function mockExportApi(): Promise<unknown> {
	return delay(new Blob(['demo export content'], { type: 'text/plain' }))
}

/** 导入接口模拟（BaseBatchImport） */
export function mockImportApi(): Promise<unknown> {
	return delay({
		status: 0,
		message: 'success',
		data: {
			totalCount: 10,
			successCount: 8,
			failCount: 2,
			detailList: [
				{ rowNum: 2, importContent: 'E1002 王五', success: true, failReason: '' },
				{ rowNum: 3, importContent: 'E1003 张三', success: false, failReason: '工号不存在' },
				{ rowNum: 6, importContent: 'E1006 李四', success: false, failReason: '日期格式错误' }
			]
		}
	})
}

/** 模板下载接口模拟 */
export function mockTemplateApi(): Promise<unknown> {
	return delay(new Blob(['demo template'], { type: 'application/vnd.ms-excel' }))
}
