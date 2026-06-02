/**
 * 从上传文件中提取文本，支持 txt / docx / xlsx / pdf
 */
import ExcelJS from 'exceljs'
import mammoth from 'mammoth'

const ALLOWED_TYPES = [
  'text/plain',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'application/pdf'
]
const ALLOWED_EXT = ['.txt', '.docx', '.xlsx', '.xls', '.pdf']

export function isAllowedDocument(file: File): boolean {
  const ext = '.' + (file.name.split('.').pop() || '').toLowerCase()
  return ALLOWED_EXT.includes(ext) || ALLOWED_TYPES.includes(file.type)
}

export function getAcceptString(): string {
  return '.txt,.docx,.xls,.xlsx,.pdf'
}

/** TXT: 直接读文本 */
function readTxt(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve((reader.result as string) || '')
    reader.onerror = () => reject(new Error('读取 TXT 失败'))
    reader.readAsText(file, 'UTF-8')
  })
}

/** DOCX: 使用 mammoth 提取文本 */
async function readDocx(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer()
  const result = await mammoth.extractRawText({ arrayBuffer })
  return result.value || ''
}

/** XLSX/XLS: 使用 exceljs 提取文本 */
async function readXlsx(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer()
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(arrayBuffer as ArrayBuffer)
  const parts: string[] = []
  workbook.worksheets.forEach((sheet) => {
    const rows: string[] = []
    sheet.eachRow((row) => {
      const cells = row.values as (string | number | undefined)[]
      if (cells && cells.length > 1) {
        rows.push(
          (cells.slice(1) as (string | number)[])
            .map((c) => (c == null ? '' : String(c)))
            .join('\t')
        )
      }
    })
    parts.push(`[${sheet.name}]\n` + rows.join('\n'))
  })
  return parts.join('\n\n')
}

/** PDF: 使用 pdfjs-dist 提取文本（禁用 worker 避免打包问题） */
async function readPdf(file: File): Promise<string> {
  const pdfjsLib = await import('pdfjs-dist')
  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({
    data: arrayBuffer,
    useSystemFonts: true,
    disableFontFace: true
  }).promise
  const numPages = pdf.numPages
  const parts: string[] = []
  for (let i = 1; i <= numPages; i++) {
    const page = await pdf.getPage(i)
    const content = await page.getTextContent()
    const text = content.items
      .map((item: { str?: string }) => item.str || '')
      .join(' ')
    parts.push(text)
  }
  return parts.join('\n\n')
}

export async function readFileAsText(file: File): Promise<string> {
  const ext = (file.name.split('.').pop() || '').toLowerCase()
  const type = file.type

  if (ext === 'txt' || type === 'text/plain') return readTxt(file)
  if (ext === 'docx' || type.includes('wordprocessingml')) return readDocx(file)
  if (ext === 'xlsx' || ext === 'xls' || type.includes('spreadsheetml') || type.includes('ms-excel')) return readXlsx(file)
  if (ext === 'pdf' || type === 'application/pdf') return readPdf(file)

  throw new Error(`不支持的文件类型: ${file.name}`)
}
