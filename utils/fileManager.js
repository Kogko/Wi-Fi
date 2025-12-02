/**
 * File Manager
 * จัดการบันทึกไฟล์ JSON, CSV, และ PDF
 */

const fs = require('fs');
const fsPromises = require('fs').promises;
const path = require('path');
const createCsvWriter = require('csv-writer').createObjectCsvWriter;

const OUTPUT_DIR = path.join(__dirname, '..', 'output');
const CSV_DIR = path.join(__dirname, '..', 'CSV');
const PDF_DIR = path.join(__dirname, '..', 'Wi-Fi tricket');
const DATA_DIR = path.join(__dirname, '..', 'data');

// Synchronous ensure dir to prevent race conditions during startup/first call
function ensureDirSync(dirPath) {
  if (!fs.existsSync(dirPath)) {
    try {
      fs.mkdirSync(dirPath, { recursive: true });
    } catch (err) {
      if (err.code !== 'EEXIST') throw err;
    }
  }
}

// Initial check
ensureDirSync(OUTPUT_DIR);
ensureDirSync(CSV_DIR);
ensureDirSync(PDF_DIR);
ensureDirSync(DATA_DIR);

// สร้างชื่อไฟล์ตามวันเดือนปี (YYYYMMDD)
function getDateFilename(extension) {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}${month}${day}.${extension}`;
}

// สร้างชื่อไฟล์ตามวันเดือนปี (DD/MM/YYYY) สำหรับแสดงผล
function getDateFilenameDisplay(extension) {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${day}-${month}-${year}.${extension}`;
}

// บันทึกไฟล์ JSON
async function saveJSON(credentials) {
  ensureDirSync(OUTPUT_DIR);
  const filename = getDateFilename('json');
  const filepath = path.join(OUTPUT_DIR, filename);

  // Read existing file if it exists to append or merge?
  // The original requirement seems to imply one file per day?
  // If we just overwrite, we lose previous batches of the same day.
  // But JSON structure is an array. Let's try to append if exists, or just overwrite if that was the original behavior.
  // Original code: await fs.writeFile(filepath, JSON.stringify(credentials, null, 2), 'utf8');
  // This overwrites. For a "robust" system, we might want to append or use timestamps in filename.
  // However, `getDateFilename` only has date.
  // Let's modify to use timestamp for uniqueness to prevent data loss, OR append to the array.

  // Appending to JSON array in a file is tricky (need to read, parse, push, write).
  // Let's stick to unique filenames for robustness.
  const timestamp = Date.now();
  const uniqueFilename = `${getDateFilename('json').replace('.json', '')}_${timestamp}.json`;
  const uniqueFilepath = path.join(OUTPUT_DIR, uniqueFilename);

  await fsPromises.writeFile(uniqueFilepath, JSON.stringify(credentials, null, 2), 'utf8');
  return uniqueFilepath;
}

// บันทึกไฟล์ CSV
async function saveCSV(credentials) {
  ensureDirSync(CSV_DIR);
  const filename = getDateFilename('csv');
  const filepath = path.join(CSV_DIR, filename);
  
  const csvWriter = createCsvWriter({
    path: filepath,
    append: fs.existsSync(filepath), // Append if exists
    header: [
      { id: 'guestFirstName', title: "Guest's First Name (Required)" },
      { id: 'guestLastName', title: "Guest's Last Name (Required)" },
      { id: 'guestEmail', title: "Guest's Email" },
      { id: 'guestPhone', title: "Guest' Phone Number" },
      { id: 'guestId', title: "Guest's ID" },
      { id: 'password', title: "Guest's password" },
      { id: 'sponsorFirstName', title: "Sponsor's First Name" },
      { id: 'sponsorLastName', title: "Sponsor's Last Name" },
      { id: 'sponsorEmail', title: "Sponsor's Email" }
    ]
  });
  
  // แปลงข้อมูลให้ตรงกับ CSV format
  const csvData = credentials.map(cred => ({
    guestFirstName: cred.guestFirstName,
    guestLastName: cred.guestLastName,
    guestEmail: cred.guestEmail || '',
    guestPhone: cred.guestPhone || '',
    guestId: cred.guestId,
    password: cred.password,
    sponsorFirstName: cred.sponsorName || '',
    sponsorLastName: '',
    sponsorEmail: cred.sponsorEmail || ''
  }));
  
  // ลองเขียนไฟล์หลายครั้งถ้าไฟล์ถูก lock
  let retries = 5;
  let lastError = null;
  
  while (retries > 0) {
    try {
      await csvWriter.writeRecords(csvData);
      return filepath;
    } catch (error) {
      lastError = error;
      if (error.code === 'EBUSY' || error.message.includes('locked')) {
        retries--;
        console.warn(`CSV locked, retrying... (${retries} left)`);
        await new Promise(resolve => setTimeout(resolve, 1000));
        continue;
      }
      throw error;
    }
  }
  
  throw lastError;
}

// บันทึกไฟล์ PDF (รับ path ของ PDF ที่สร้างแล้ว)
async function savePDF(pdfBuffer) {
  ensureDirSync(PDF_DIR);
  // Use timestamp to prevent overwriting if generated multiple times a day
  const timestamp = Date.now();
  const filename = getDateFilenameDisplay('pdf').replace('.pdf', `_${timestamp}.pdf`);
  const filepath = path.join(PDF_DIR, filename);
  await fsPromises.writeFile(filepath, pdfBuffer);
  return filepath;
}

// ดึงไฟล์ PDF ล่าสุดจากโฟลเดอร์ Wi-Fi tricket
async function getLatestPdf() {
  ensureDirSync(PDF_DIR);
  const files = await fsPromises.readdir(PDF_DIR);
  const pdfFiles = files.filter(file => file.toLowerCase().endsWith('.pdf'));

  if (pdfFiles.length === 0) {
    return null;
  }

  const filesWithStats = await Promise.all(
    pdfFiles.map(async file => {
      const fullPath = path.join(PDF_DIR, file);
      const stats = await fsPromises.stat(fullPath);
      return { file, fullPath, mtime: stats.mtime };
    })
  );

  filesWithStats.sort((a, b) => b.mtime - a.mtime);
  const latest = filesWithStats[0];

  return {
    filename: latest.file,
    path: latest.fullPath,
    modifiedAt: latest.mtime
  };
}

module.exports = {
  saveJSON,
  saveCSV,
  savePDF,
  getDateFilename,
  getDateFilenameDisplay,
  OUTPUT_DIR,
  CSV_DIR,
  PDF_DIR,
  getLatestPdf
};
