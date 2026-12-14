/*
 * @Description  : BaseUnitSearch 对外类型（单位选项）
 */

/** 单位行（适配器 searchUnit 返回，unitPk / unitName 之外的业务字段原样保留） */
export interface UnitOption {
	/** 单位链路编号 */
	unitPk: string
	/** 单位名称 */
	unitName: string
	/** 适配器返回的其余业务字段（change 事件原样返回） */
	[key: string]: unknown
}
