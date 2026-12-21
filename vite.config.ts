import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import dts from 'vite-plugin-dts'
import { createSvgIconsPlugin } from 'vite-plugin-svg-icons'
import path from 'node:path'

/** 汇总按需产物中的全部组件 CSS 为整包 dist/style.css；并为无样式组件补齐空 CSS，保证组件级样式路径恒存在 */
function aggregateCssPlugin(): Plugin {
	return {
		name: 'aggregate-css',
		generateBundle(_, bundle) {
			const fileNames = new Set(Object.keys(bundle))
			const componentDirs = new Set(
				[...fileNames]
					.map((f) => f.match(/^(components\/[^/]+)\/.+\.js$/)?.[1])
					.filter((dir): dir is string => Boolean(dir))
			)
			const cssSources: string[] = []
			for (const [, asset] of Object.entries(bundle)) {
				if (asset.type === 'asset' && asset.fileName.endsWith('.css') && asset.fileName !== 'style.css') {
					cssSources.push(
						typeof asset.source === 'string' ? asset.source : Buffer.from(asset.source).toString()
					)
				}
			}
			for (const dir of componentDirs) {
				if (!fileNames.has(`${dir}/index.css`)) {
					this.emitFile({ type: 'asset', fileName: `${dir}/index.css`, source: '' })
				}
			}
			if (cssSources.length > 0) {
				this.emitFile({ type: 'asset', fileName: 'style.css', source: cssSources.join('\n') })
			}
			// 组件 JS 自引用组件级 CSS：显式导入（非 resolver 场景）同样能带上样式。
			// 遍历全部 SFC 包装 chunk（facadeModuleId 为 .vue 本身，chunk 文件名可能带后缀如 index2/index3），
			// 按相对 src 的同名 .css 产物注入 import，同时覆盖顶层组件与嵌套子组件（如 ImportResult、BasePreview/components）。
			const srcRoot = path.resolve(import.meta.dirname, 'src').replace(/\\/g, '/')
			let patched = 0
			for (const [fileName, chunk] of Object.entries(bundle)) {
				if (chunk.type !== 'chunk' || !chunk.facadeModuleId) continue
				const normalizedFacade = chunk.facadeModuleId.replace(/\\/g, '/')
				if (!normalizedFacade.endsWith('.vue')) continue
				if (!normalizedFacade.startsWith(`${srcRoot}/`)) continue
				const cssFile = normalizedFacade.slice(srcRoot.length + 1).replace(/\.vue$/, '.css')
				if (!fileNames.has(cssFile)) continue
				const relCss = path.posix.relative(path.posix.dirname(fileName), cssFile)
				const importStmt = `import "${relCss.startsWith('.') ? relCss : `./${relCss}`}";`
				if (chunk.code.includes(importStmt)) continue
				chunk.code = `${importStmt}\n${chunk.code}`
				patched += 1
			}
			console.log(`[inject-css] patched ${patched} component wrappers`)
		}
	}
}

export default defineConfig({
	plugins: [
		vue(),
		// SVG sprite：src/assets/svg 下的图标生成 symbol（id 为 icon-[name]），供 BaseIcon 使用
		createSvgIconsPlugin({
			iconDirs: [path.resolve(import.meta.dirname, 'src/assets/svg')],
			symbolId: 'icon-[name]',
			inject: 'body-last',
			customDomId: '__svg__icons__dom__'
		}),
		dts({
			tsconfigPath: './tsconfig.json',
			rollupTypes: false,
			// tsconfig 同时包含 playground 供类型检查，声明产物需限定在 src 下输出，
			// 否则 entryRoot 会推断为仓库根，产出 dist/src/... 与 package.json 的 types 路径不一致
			entryRoot: 'src',
			include: ['src/**/*.ts', 'src/**/*.vue']
		}),
		aggregateCssPlugin()
	],
	resolve: {
		alias: {
			'@': path.resolve(import.meta.dirname, 'src')
		}
	},
	css: {
		preprocessorOptions: {
			scss: {
				api: 'modern-compiler',
				additionalData: '@use "@/assets/scss/var" as *;'
			}
		}
	},
	server: {
		port: 9014,
		// playground 位于子目录，fs.allow 需为仓库根绝对路径，否则 root=playground 时会解析到 playground 自身
		fs: { allow: [path.resolve(import.meta.dirname)] }
	},
	build: {
		lib: {
			entry: {
				index: path.resolve(import.meta.dirname, 'src/index.ts'),
				resolver: path.resolve(import.meta.dirname, 'src/resolver.ts'),
				// 可选入口：宿主导入后向 body 注入内置图标 sprite（BaseIcon 直接可用）
				'svg-icons': path.resolve(import.meta.dirname, 'src/svg-icons.ts'),
				// 独立预览入口：重依赖不进入主入口组件图，未使用预览的宿主无需安装
				preview: path.resolve(import.meta.dirname, 'src/preview.ts')
			},
			formats: ['es']
		},
		// 按 chunk 输出 CSS，配合 preserveModules 实现组件级样式按需引入
		cssCodeSplit: true,
		rollupOptions: {
			external: (id: string) =>
				[
					'vue',
					'element-plus',
					'@element-plus/icons-vue',
					'dayjs',
					'vue-router',
					'@js-preview/docx',
					'@js-preview/excel',
					'@js-preview/pdf',
					'pdf-vue3',
					'xgplayer'
				].some((dep) => id === dep || id.startsWith(`${dep}/`)),
			output: {
				exports: 'named',
				// 每个模块独立产物（目录结构与 src 对齐），消费端可按需 tree-shaking
				preserveModules: true,
				preserveModulesRoot: 'src',
				// SFC 模块名带 .vue 后缀，产物统一为 <name>.js，保证 components/<Name>/index.css 路径可预测
				entryFileNames: (chunk) => `${chunk.name.replace(/\.vue$/, '')}.js`
			}
		},
		// 组件引用的 png 全部内联为 base64，避免产物携带散落资源文件
		assetsInlineLimit: 100000
	}
})
