const XLSX = require('xlsx');
const path = require('path');

const filePath = path.join(__dirname, 'ส่งข้อมูลออมสิน050569.xls');
const workbook = XLSX.readFile(filePath, { cellDates: true });
const sheetName = workbook.SheetNames[0];
const worksheet = workbook.Sheets[sheetName];

// Get raw JSON data
const data = XLSX.utils.sheet_to_json(worksheet, { raw: false, dateNF: "yyyy-mm-dd" });

console.log(data.slice(0, 5));
