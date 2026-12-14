/*
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2026-03-04 15:48:01
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-12-07 19:00:00
 * @FilePath     : /work-attendance-web/src/utils/index.ts
 * @Description  : 通用工具（深拷贝、URL 查询参数解析、接口成功判定）
 *
 */
export const deepClone = (obj, seen?: WeakMap<object, unknown>) => {
	if (obj === null) return null
	if (typeof obj !== 'object') return obj
	const visited = seen || new WeakMap<object, unknown>()
	// 循环引用：命中已克隆对象时复用克隆体，避免无限递归爆栈（同时保留共享引用关系）
	if (visited.has(obj)) return visited.get(obj)
	// Blob / File 等宿主对象内部状态无法通过枚举属性还原，原样返回
	if (typeof Blob !== 'undefined' && obj instanceof Blob) return obj
	if (obj instanceof Date) {
		const date = new Date()
		date.setTime(obj.getTime())
		return date
	}
	if (obj instanceof RegExp) {
		const re = new RegExp(obj.source, obj.flags)
		re.lastIndex = obj.lastIndex
		return re
	}
	// 数组必须走独立分支：Object.create(Array.prototype) 得到的是普通对象，不具备数组行为（length/索引/spread 全失效）
	if (Array.isArray(obj)) {
		const cloned: unknown[] = []
		visited.set(obj, cloned)
		obj.forEach((item) => cloned.push(deepClone(item, visited)))
		return cloned
	}
	if (obj instanceof Map) {
		const map = new Map()
		visited.set(obj, map)
		obj.forEach((value, key) => map.set(deepClone(key, visited), deepClone(value, visited)))
		return map
	}
	if (obj instanceof Set) {
		const set = new Set()
		visited.set(obj, set)
		obj.forEach((value) => set.add(deepClone(value, visited)))
		return set
	}
	// 用原型创建空对象，兼容 Object.create(null) 等无 constructor 的对象
	const newObj = Object.create(Object.getPrototypeOf(obj))
	visited.set(obj, newObj)
	for (const key in obj) {
		// 不直接调用 obj.hasOwnProperty，避免原型链被污染或对象无该继承方法时出错
		if (Object.prototype.hasOwnProperty.call(obj, key)) {
			newObj[key] = deepClone(obj[key], visited)
		}
	}
	return newObj
}
/**
 * URL 查询参数类型
 */
type QueryParams = Record<string, string | string[]>

/**
 * 安全解码 URL 组件：非法百分号编码时回退原始值，不影响其它参数解析
 * @param value - 待解码字符串
 * @returns 解码结果
 */
function safeDecode(value: string): string {
	try {
		return decodeURIComponent(value)
	} catch {
		return value
	}
}

/**
 * 获取 URL 查询参数
 * @param url - URL 地址
 * @returns 查询参数对象
 */

export const getQuery = (url: string): QueryParams => {
	// 非字符串入参直接返回空对象（兼容旧实现兜底行为）
	if (typeof url !== 'string') return {}
	// 提取查询字符串
	const search = url.includes('?') ? url.split('?')[1] : url
	if (!search) return {}

	// 解析参数
	return search.split('&').reduce((params, item) => {
		// 跳过空项
		if (!item) return params
		// 按第一个 "=" 切分，保留值中后续的 "="（如 token=aa==bb）
		const equalsIndex = item.indexOf('=')
		const rawKey = equalsIndex >= 0 ? item.slice(0, equalsIndex) : item
		const rawValue = equalsIndex >= 0 ? item.slice(equalsIndex + 1) : ''
		const key = safeDecode(rawKey)
		const value = safeDecode(rawValue)
		// 处理数组参数
		if (key.endsWith('[]')) {
			const arrayKey = key.slice(0, -2)
			return {
				...params,
				[arrayKey]: Array.isArray(params[arrayKey]) ? [...(params[arrayKey] as string[]), value] : [value]
			}
		}
		// 处理普通参数
		return {
			...params,
			[key]: value
		}
	}, {} as QueryParams)
}

/**
 * 统一接口成功判定（标准响应契约：status === 0 为成功）
 * @param res - 接口响应
 * @returns 是否成功
 */
export const isResSuccess = (res): boolean => {
	return !!res && res.status === 0
}
