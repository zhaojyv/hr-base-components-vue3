/*
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2025-04-16 09:33:59
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2025-04-16 09:34:45
 * @FilePath     : /work-attendance-web/prettier.config.js
 * @Description  :
 *
 */

module.exports = {
	printWidth: 120, //一行的字符数，如果超过会进行换行
	tabWidth: 4, //缩进空格数
	useTabs: true, //是否使用tab进行缩进，默认为false，表示用空格进行缩减
	semi: false, //行位是否使用分号，默认为true
	vueIndentScriptAndStyle: false, //是否缩进Vue文件中的代码<script>和<style>标记。默认为false
	singleQuote: true, //是否使用单引号
	quoteProps: 'as-needed', //对象的key是否使用引号，只有需要的时候才使用
	bracketSpacing: true, //对象大括号直接是否有空格，默认为true，效果：{ foo: bar }
	trailingComma: 'none', //是否使用尾逗号，有三个可选值"<none|es5|all>"
	jsxSingleQuote: false, //在jsx中是否使用单引号
	arrowParens: 'always', //箭头函数参数是否使用括号
	insertPragma: false, //是否在文件顶部插入一个特殊的@format标识
	requirePragma: false, //文件顶部是否有特殊的@format标识
	proseWrap: 'never', // 是否换行
	htmlWhitespaceSensitivity: 'css', //指定HTML文件的全局空白区域敏感度
	endOfLine: 'auto', //换行符使用
	bracketSameLine: false, //大括号单独一行
	embeddedLanguageFormatting: 'auto', //是否格式化内嵌的代码块
	overrides: [
		{
			files: '*.vue',
			options: {
				parser: 'vue',
				jsxSingleQuote: true, // JSX使用单引号
				singleAttributePerLine: true, // 属性单行显示（v3内建）
				htmlWhitespaceSensitivity: 'ignore' //html空白敏感度
			}
		}
	]
}
