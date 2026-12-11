/*
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-12-11 13:40:00
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-11 13:40:00
 * @FilePath     : /hr-base-components-vue3/src/utils/color.ts
 * @Description  : 颜色转换工具（hex/rgb 互转、变浅/变深），供主题色推导使用
 *
 */

/** hex 颜色转 rgb 数组；非法输入返回 [0, 0, 0] */
export function hexToRgb(str: string): number[] {
	if (!str) return [0, 0, 0]
	const hexs = str.replace('#', '').match(/../g)
	if (!hexs) return [0, 0, 0]
	return hexs.map((hex) => parseInt(hex, 16))
}

/** rgb 转 hex 颜色 */
export function rgbToHex(r: number, g: number, b: number): string {
	const hexs = [r.toString(16), g.toString(16), b.toString(16)]
	for (let i = 0; i < 3; i++) {
		if (hexs[i].length === 1) hexs[i] = `0${hexs[i]}`
	}
	return `#${hexs.join('')}`
}

/** 变浅颜色值：level 0-1，越大越接近白色 */
export function getLightColor(color: string, level: number): string {
	const rgb = hexToRgb(color)
	for (let i = 0; i < 3; i++) {
		rgb[i] = Math.floor((255 - rgb[i]) * level + rgb[i])
	}
	return rgbToHex(rgb[0], rgb[1], rgb[2])
}

/** 变深颜色值：level 0-1，越大越接近黑色 */
export function getDarkColor(color: string, level: number): string {
	const rgb = hexToRgb(color)
	for (let i = 0; i < 3; i++) {
		rgb[i] = Math.floor(rgb[i] * (1 - level))
	}
	return rgbToHex(rgb[0], rgb[1], rgb[2])
}
