/*
 * @Description  : unplugin-vue-components 解析器：Base* 组件按需自动导入（含组件级样式）
 */

/** 解析结果（结构兼容 unplugin-vue-components 的 ComponentResolveResult） */
export interface BaseResolverResult {
	name: string
	from: string
	sideEffects?: string[]
}

export interface BaseComponentsVue3ResolverOptions {
	/** 是否随组件自动引入对应 CSS，默认 true；若已手动全量引入 dist/style.css 可设为 false */
	importStyle?: boolean
}

/**
 * unplugin-vue-components 解析器
 * 用法：Components({ resolvers: [BaseComponentsVue3Resolver()] })
 */
export function BaseComponentsVue3Resolver(options: BaseComponentsVue3ResolverOptions = {}) {
	const { importStyle = true } = options
	return {
		type: 'component' as const,
		resolve(name: string): BaseResolverResult | undefined {
			if (!name.startsWith('Base')) return undefined
			return {
				name,
				from: 'hr-base-components-vue3',
				sideEffects: importStyle ? [`hr-base-components-vue3/dist/components/${name}/index.css`] : undefined
			}
		}
	}
}
