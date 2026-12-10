/*
 * @Author       : 赵景宇 zhaojingyu@yto.net.cn
 * @Date         : 2024-10-16 09:10:48
 * @LastEditors  : 赵景宇 zhaojingyu@yto.net.cn
 * @LastEditTime : 2026-10-12 13:13:46
 * @FilePath     : /work-attendance-web/src/utils/download.ts
 * @Description  :
 *
 */

/** 下载前校验结果 */
interface DownloadCheckResult {
	success: boolean
	data?: unknown
}

/**
 * 检查返回的数据是否为Blob格式
 * @param {unknown} data - 要检查的数据
 * @returns {Promise<DownloadCheckResult>} - 检查结果
 */
export const checkUploadFile = (data: unknown): Promise<DownloadCheckResult> => {
	return new Promise<DownloadCheckResult>((resolve, reject) => {
		if (data instanceof Blob) {
			// 尝试将blob转换为文本并解析为JSON
			const reader = new FileReader()
			reader.onload = (e) => {
				try {
					const responseText = String(e.target?.result || '')
					const jsonResponse = JSON.parse(responseText)
					resolve(jsonResponse.success ? { success: true } : { success: false, data: jsonResponse })
				} catch (error) {
					// 解析失败，认为是正常的blob文件
					resolve({ success: true, data: data })
				}
			}
			reader.onerror = (error) => {
				reject(error)
			}
			reader.readAsText(data)
		} else {
			resolve({ success: false, data: data })
		}
	})
}
/**
 * 下载文件
 * 下载前自动校验后端返回的数据：若为错误信息JSON(如导出失败提示)，则不触发下载并返回失败结果；若为正常文件流，则直接下载。
 * @param {BlobPart} data - 要下载的数据
 * @param {string} filename - 文件名
 * @returns {Promise<{success: boolean, data: unknown}>} - 下载结果
 */
export function downloadFile(data, filename) {
	return new Promise((resolve) => {
		if (!data || (data instanceof Blob && data.size === 0)) {
			console.error('下载数据为空')
			resolve({ success: false, data: null })
			return
		}

		// 下载前校验后端返回的数据，错误信息JSON(通常较小)需要拦截，大文件直接下载避免FileReader读取卡顿
		const needCheck = data instanceof Blob && data.size < 1024 * 1024
		const download = () => {
			try {
				const blob = new Blob([data])
				const url = URL.createObjectURL(blob)
				const a = document.createElement('a')
				Object.assign(a, {
					href: url,
					download: filename,
					style: 'display: none'
				})
				document.body.appendChild(a)
				a.click()
				document.body.removeChild(a) // 移除创建的元素
				URL.revokeObjectURL(url) // 释放 URL.createObjectURL 创建的 URL
				resolve({ success: true, data })
			} catch (error) {
				console.error('文件下载失败:', error)
				resolve({ success: false, data: error })
			}
		}

		if (!needCheck) {
			download()
			return
		}

		checkUploadFile(data)
			.then((result) => {
				if (!result.success) {
					// 后端返回错误信息，拦截下载
					console.error('下载失败:', result.data)
					resolve(result)
					return
				}
				download()
			})
			.catch((error) => {
				console.error('文件下载失败:', error)
				resolve({ success: false, data: error })
			})
	})
}
