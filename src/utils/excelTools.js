import ExcelJS from 'exceljs'
/**
 * 简单数据 excel导出
 * @param {[ { header: '姓名', key: 'name', width: 20 }]} columns  表头
 * @param {Array} dataList 数据
 * @param {string} excelName 文件名
 */
export function DeriveExcel(columns, dataList, excelName) {
    // 创建一个新的工作簿
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Sheet 1'); // 创建一个工作表

    // 定义表头样式
    const headerStyle = {
        font: { bold: true, size: 14 },
        alignment: { horizontal: 'center' },
        border: {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
        },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCCCCCC' } }
    };

    // 定义数据样式
    const dataStyle = {
        alignment: { horizontal: 'center' },
        border: {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
        }
    };


    // 设置列标题
    worksheet.columns = columns
    // 设置表头样式
    worksheet.getRow(1).eachCell((cell) => {
        cell.style = headerStyle;
    });

    dataList.forEach(rowData => {
        const row = worksheet.addRow(rowData);
        row.eachCell((cell) => {
            cell.style = dataStyle;
        });
    });// 添加数据行
    // worksheet.addRows(dataList); 

    // 创建一个 Blob 并下载文件
    workbook.xlsx.writeBuffer().then((buffer) => {
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `${excelName}.xlsx`;
        link.click(); // 模拟点击下载文件
    });
}


export async function ImportExcel(files) {
    return new Promise((resolve, reject) => {
        // 创建Workbook实例
        const workbook = new ExcelJS.Workbook();
        // 使用FileReader对象来读取文件内容
        const fileReader = new FileReader();

        // 二进制字符串的形式加载文件
        fileReader.readAsArrayBuffer(files[0]);

        fileReader.onload = async (ev) => {
            try {
                // 从 buffer中加载数据解析
                await workbook.xlsx.load(ev.target.result);

                // 获取第一个worksheet内容
                const worksheet = workbook.getWorksheet(1);

                // 获取第一行的标题
                const headers = [];
                worksheet.getRow(1).eachCell((cell) => {
                    headers.push(cell.value);
                });
                console.log("headers", headers);

                // 创建一个空的JavaScript对象数组，用于存储解析后的数据
                const data = [];

                // 遍历工作表的每一行（从第二行开始，因为第一行通常是标题行）
                for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
                    const rowData = {};
                    const row = worksheet.getRow(rowNumber);

                    // 遍历当前行的每个单元格
                    row.eachCell((cell, colNumber) => {
                        // 获取标题对应的键，并将当前单元格的值存储到相应的属性名中
                        rowData[headers[colNumber - 1]] = cell.value;
                    });

                    // 将当前行的数据对象添加到数组中
                    data.push(rowData);
                }

                // 返回解析后的数据
                resolve(data);
            } catch (error) {
                reject(error);
            }
        };

        fileReader.onerror = (error) => {
            reject(error);
        };
    });
}