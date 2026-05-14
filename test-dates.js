const date1 = "05/05/2569"; // START_DAT
const date2 = "12/31/69"; // End_date from {raw: false}
const date3 = 244714; // End_date from {raw: true}

// function to parse 05/05/2569 (DD/MM/YYYY)
function parseThaiDate(str) {
  if (!str) return null;
  const parts = String(str).split('/');
  if (parts.length === 3) {
    const d = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    let y = parseInt(parts[2], 10);
    if (y > 2500) y -= 543; // Convert Buddhist year to Gregorian
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
  return null;
}

// function to parse excel date
function excelDateToJSDate(serial) {
  const utc_days  = Math.floor(serial - 25569);
  const utc_value = utc_days * 86400;                                        
  const date_info = new Date(utc_value * 1000);
  // Excel thinks it's year 2569, which is 2569 - 543 = 2026
  let year = date_info.getFullYear();
  if (year > 2500) year -= 543;
  return `${year}-${String(date_info.getMonth()+1).padStart(2, '0')}-${String(date_info.getDate()).padStart(2, '0')}`;
}

console.log("START_DAT:", parseThaiDate(date1));
console.log("End_date (serial):", excelDateToJSDate(date3));

