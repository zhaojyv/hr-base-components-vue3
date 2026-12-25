/*
 * @Description  : Base 组件自动注册表（由 scripts/generate-components-index.mjs 生成，请勿手动修改）
 *                 新增组件：创建 src/components/BaseXxx/index.vue 后，dev / build / typecheck 前会自动重新生成
 */

import type { Component } from 'vue'
import BaseAction from './BaseAction/index.vue'
import BaseAuth from './BaseAuth/index.vue'
import BaseBack from './BaseBack/index.vue'
import BaseBatchImport from './BaseBatchImport/index.vue'
import BaseCard from './BaseCard/index.vue'
import BaseCompanyTree from './BaseCompanyTree/index.vue'
import BaseDetail from './BaseDetail/index.vue'
import BaseDialog from './BaseDialog/index.vue'
import BaseEmpty from './BaseEmpty/index.vue'
import BaseExport from './BaseExport/index.vue'
import BaseForm from './BaseForm/index.vue'
import BaseFuzzyMatchEmp from './BaseFuzzyMatchEmp/index.vue'
import BaseFuzzyMatchOperateType from './BaseFuzzyMatchOperateType/index.vue'
import BaseIcon from './BaseIcon/index.vue'
import BaseImport from './BaseImport/index.vue'
import BaseInputNumber from './BaseInputNumber/index.vue'
import BaseOrgTree from './BaseOrgTree/index.vue'
import BasePage from './BasePage/index.vue'
import BasePreview from './BasePreview/index.vue'
import BaseQueryEmployeeMultiple from './BaseQueryEmployeeMultiple/index.vue'
import BaseSearch from './BaseSearch/index.vue'
import BaseSelect from './BaseSelect/index.vue'
import BaseSensitive from './BaseSensitive/index.vue'
import BaseShiftSelect from './BaseShiftSelect/index.vue'
import BaseShiftTimeCell from './BaseShiftTimeCell/index.vue'
import BaseStatPanel from './BaseStatPanel/index.vue'
import BaseSteps from './BaseSteps/index.vue'
import BaseTable from './BaseTable/index.vue'
import BaseTableSearch from './BaseTableSearch/index.vue'
import BaseText from './BaseText/index.vue'
import BaseTimeRecordCell from './BaseTimeRecordCell/index.vue'
import BaseTip from './BaseTip/index.vue'
import BaseTitle from './BaseTitle/index.vue'
import BaseUnitSearch from './BaseUnitSearch/index.vue'

/** 组件名 → 组件映射（install 时遍历全局注册） */
export const components: Record<string, Component> = {
	BaseAction,
	BaseAuth,
	BaseBack,
	BaseBatchImport,
	BaseCard,
	BaseCompanyTree,
	BaseDetail,
	BaseDialog,
	BaseEmpty,
	BaseExport,
	BaseForm,
	BaseFuzzyMatchEmp,
	BaseFuzzyMatchOperateType,
	BaseIcon,
	BaseImport,
	BaseInputNumber,
	BaseOrgTree,
	BasePage,
	BasePreview,
	BaseQueryEmployeeMultiple,
	BaseSearch,
	BaseSelect,
	BaseSensitive,
	BaseShiftSelect,
	BaseShiftTimeCell,
	BaseStatPanel,
	BaseSteps,
	BaseTable,
	BaseTableSearch,
	BaseText,
	BaseTimeRecordCell,
	BaseTip,
	BaseTitle,
	BaseUnitSearch
}

export {
	BaseAction,
	BaseAuth,
	BaseBack,
	BaseBatchImport,
	BaseCard,
	BaseCompanyTree,
	BaseDetail,
	BaseDialog,
	BaseEmpty,
	BaseExport,
	BaseForm,
	BaseFuzzyMatchEmp,
	BaseFuzzyMatchOperateType,
	BaseIcon,
	BaseImport,
	BaseInputNumber,
	BaseOrgTree,
	BasePage,
	BasePreview,
	BaseQueryEmployeeMultiple,
	BaseSearch,
	BaseSelect,
	BaseSensitive,
	BaseShiftSelect,
	BaseShiftTimeCell,
	BaseStatPanel,
	BaseSteps,
	BaseTable,
	BaseTableSearch,
	BaseText,
	BaseTimeRecordCell,
	BaseTip,
	BaseTitle,
	BaseUnitSearch
}
