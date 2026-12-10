import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import dts from 'vite-plugin-dts'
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
					cssSources.push(typeof asset.source === 'string' ? asset.source : Buffer.from(asset.source).toString())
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
		}
	}
}

export default defineConfig({
	plugins: [
		vue(),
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
				resolver: path.resolve(import.meta.dirname, 'src/resolver.ts')
			},
			formats: ['es']
		},
		// 按 chunk 输出 CSS，配合 preserveModules 实现组件级样式按需引入
		cssCodeSplit: true,
		rollupOptions: {
			external: ['vue', 'element-plus', '@element-plus/icons-vue', 'dayjs'],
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
