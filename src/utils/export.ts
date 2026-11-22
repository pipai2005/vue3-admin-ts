// 通用 Excel 导出：数据 + 列映射 → xlsx 文件下载。
// 与具体页面解耦，任何表格传 { key, title } 映射即可复用。
//
// xlsx 体积大（~280KB），用动态 import 懒加载：只有用户真正点"导出"时才下载这个 chunk，
// 不让它拖累用户管理页的首屏。代价是 exportToExcel 变成 async，调用方要 await。

export interface ExportColumn<T> {
  key: keyof T & string
  title: string // Excel 表头的中文名
  formatter?: (row: T) => string | number
}

export async function exportToExcel<T extends object>(
  rows: T[],
  columns: ExportColumn<T>[],
  filename = '导出数据',
) {
  // 动态导入：这一行是 code-split 的分界点，xlsx 会被打成独立 chunk
  const XLSX = await import('xlsx')

  // json_to_sheet 的 header 用我们给的中文 title；数据按 columns 顺序取值
  const header = columns.map((c) => c.title)
  const body = rows.map((row) =>
    columns.map((c) =>
      c.formatter ? c.formatter(row) : (row[c.key] as string | number),
    ),
  )
  const sheet = XLSX.utils.aoa_to_sheet([header, ...body])

  // 设置列宽（中文按 2 字符宽估算），不然默认是 8 很挤
  sheet['!cols'] = columns.map((c) => ({
    wch: Math.max(c.title.length * 2 + 2, 10),
  }))

  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, sheet, 'Sheet1')

  // 用 write 生成二进制 → Blob → 创建 a 标签点一下 → 释放 URL。
  // 不用 writeFile 是因为浏览器端 writeFile 内部也是这套，自己写可控且能加时间戳。
  const buffer = XLSX.write(book, {
    bookType: 'xlsx',
    type: 'array',
  }) as ArrayBuffer
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${filename}_${new Date().toISOString().slice(0, 10)}.xlsx`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url) // 及时释放，避免内存泄漏
}
