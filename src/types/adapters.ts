/*
 * @Description  : 组件库适配器类型定义（宿主项目按需注入，与组件功能一一对应）
 */

/** 权限匹配模式：1 单个权限；2 多个权限同时满足；3 多个权限满足一个 */
export type PermissionMatchType = string | number

/** 权限匹配字段：url 按 permissionUrl 匹配；code 按 permissionCode 匹配 */
export type PermissionMatchField = 'url' | 'code'

/** 权限树匹配参数（checkPermissionCodes） */
export interface HasPermissionOptions {
	/** 权限标识列表 */
	codes: string[]
	/** 匹配模式：1 单个权限 2 同时满足 3 满足其一 */
	type: PermissionMatchType
	/** 匹配字段 */
	matchType: PermissionMatchField
	/**
	 * 严格系统隔离：传入 systemCode 但权限树没有任何 systemCode 字段时按无权限处理（fail-close）；
	 * 缺省 false 降级为忽略过滤（兼容存量权限树未分层的宿主）
	 */
	strictSystemCode?: boolean
}

/** 组件库全局适配器集合 */
export interface BaseAdapters {
	/** 组织权限树（BaseOrgTree 首选接口） */
	getUserOrgTree?: (params?: { systemCode?: string }) => Promise<unknown>
	/** 所属单位组织树（首选接口无效时的降级接口） */
	belongOrgTree?: () => Promise<unknown>
	/** 公司组织树（BaseCompanyTree） */
	getCompanyTree?: (params?: Record<string, unknown>) => Promise<unknown>
	/** 通用解密（BaseSensitive：按加密串取明文），返回值需含 data 字段 */
	getDecryContent?: (params: { content: string }) => Promise<{ data?: unknown } | unknown>
	/** 敏感字段明文查询（BaseSensitive：按业务参数取明文），返回 { status, message, data } */
	getSensitiveFields?: (
		params: Record<string, unknown>
	) => Promise<{ status?: number; message?: string; data?: unknown }>
	/** 员工模糊匹配（BaseFuzzyMatchEmp），入参含 keyword 与组件 params */
	fuzzyMatch?: (params: Record<string, unknown>) => Promise<unknown>
	/** 操作类型模糊匹配（BaseFuzzyMatchOperateType） */
	fuzzyMatchOperateType?: (params: Record<string, unknown>) => Promise<unknown>
	/** 员工查询（BaseQueryEmployeeMultiple） */
	queryUser?: (params: Record<string, unknown>) => Promise<unknown>
	/** 单位查询（BaseUnitSearch）：入参为关键字，返回 { status, message, data } */
	searchUnit?: (keyword: string) => Promise<{
		status?: number
		message?: string
		data?: Array<{ unitPk: string; unitName: string; [key: string]: unknown }>
	}>
}

/** BaseTable 分页适配配置：不同项目分页参数名 / 响应结构不同时统一配置 */
export interface BaseTableConfig {
	/** 响应中列表数据的路径，支持 a.b.c，缺省 resultData */
	dataPath: string
	/** 响应中总条数的路径，支持 a.b.c，缺省 total */
	totalPath: string
	/** 页码参数名，缺省 pageNum */
	pageNoKey: string
	/** 每页条数参数名，缺省 pageSize */
	pageSizeKey: string
}

/** 插件安装选项 */
export interface BaseComponentsOptions {
	/** 全局适配器配置 */
	adapters?: Partial<BaseAdapters>
	/** BaseTable 全局分页配置（组件 props 优先） */
	table?: Partial<BaseTableConfig>
	/** 主题主色（缺省 #9547ec）；安装时写入 Element Plus 主色变量，也可后续调用 setTheme 覆盖 */
	themeColor?: string
}
