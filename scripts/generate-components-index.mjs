/*
 * @Description  : 自动生成 Base 组件注册表 src/components/index.ts（扫描 src/components 下各 Base 组件目录的 index.vue）
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const rootDir = join(import.meta.dirname, '..')
const componentsDir = join(rootDir, 'src', 'components')
const targetFile = join(componentsDir, 'index.ts')

const names = readdirSync(componentsDir, { withFileTypes: true })
	.filter((entry) => entry.isDirectory() && /^Base[A-Za-z0-9]+$/.test(entry.name))
	.map((entry) => entry.name)
	.filter((name) => existsSync(join(componentsDir, name, 'index.vue')))
	.sort()

if (names.length === 0) {
	console.error('[gen:components] 未找到任何 src/components/Base*/index.vue')
	process.exit(1)
}

const importLines = names.map((name) => `import ${name} from './${name}/index.vue'`).join('\n')
const objectLines = names.map((name) => `\t${name}`).join(',\n')
const exportLines = names.map((name) => `\t${name}`).join(',\n')

const content = `/*
 * @Description  : Base 组件自动注册表（由 scripts/generate-components-index.mjs 生成，请勿手动修改）
 *                 新增组件：创建 src/components/BaseXxx/index.vue 后，dev / build / typecheck 前会自动重新生成
 */

import type { Component } from 'vue'
${importLines}

/** 组件名 → 组件映射（install 时遍历全局注册） */
export const components: Record<string, Component> = {
${objectLines}
}

export {
${exportLines}
}
`

const previous = existsSync(targetFile) ? readFileSync(targetFile, 'utf8') : ''
if (previous === content) {
	console.log(`[gen:components] ${names.length} 个组件，注册表无变化`)
} else {
	writeFileSync(targetFile, content)
	console.log(`[gen:components] 已生成 ${names.length} 个组件注册表：src/components/index.ts`)
}
