const SPREADSHEET_ID = "17SIvlfE-mz5q0B2QpE4JvlpBNjWr_KZJ6kVUosgFLg";
const REQUIRED_HEADERS = ["nama", "whatsapp", "kehadiran", "jumlah", "ucapan"];

function doPost(event) {
  const parameters = event && event.parameter ? event.parameter : {};
  const requestId = String(parameters.requestId || "");

  try {
    const response = validateSubmission_(parameters);
    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheetAndColumns = findRsvpSheet_(spreadsheet);
    const row = Array(sheetAndColumns.width).fill("");

    row[sheetAndColumns.columns.nama] = response.name;
    row[sheetAndColumns.columns.whatsapp] = response.phone;
    row[sheetAndColumns.columns.kehadiran] = response.attendance;
    row[sheetAndColumns.columns.jumlah] = response.guestCount;
    row[sheetAndColumns.columns.ucapan] = response.message;

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      sheetAndColumns.sheet
        .getRange(sheetAndColumns.sheet.getLastRow() + 1, 1, 1, row.length)
        .setValues([row]);
    } finally {
      lock.releaseLock();
    }

    return createResponse_({
      type: "rsvp-result",
      requestId: requestId,
      success: true
    });
  } catch (error) {
    console.error("RSVP gagal disimpan.", error);
    return createResponse_({
      type: "rsvp-result",
      requestId: requestId,
      success: false,
      message: error.message || "RSVP gagal disimpan."
    });
  }
}

function validateSubmission_(parameters) {
  const name = String(parameters.name || "").trim();
  const phone = String(parameters.phone || "").trim();
  const attendance = String(parameters.attendance || "").trim();
  const guestCount = Number(parameters["guest-count"]);
  const message = String(parameters.message || "").trim();

  if (!name || name.length > 70) throw new Error("Nama tidak valid.");
  if (!phone || phone.length > 20) throw new Error("Nomor WhatsApp tidak valid.");
  if (attendance !== "Hadir" && attendance !== "Tidak Hadir") {
    throw new Error("Pilihan kehadiran tidak valid.");
  }
  if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > 5) {
    throw new Error("Jumlah tamu tidak valid.");
  }
  if (message.length > 280) throw new Error("Ucapan melebihi batas karakter.");

  return {
    name: name,
    phone: phone,
    attendance: attendance,
    guestCount: guestCount,
    message: message
  };
}

function findRsvpSheet_(spreadsheet) {
  const sheets = spreadsheet.getSheets();

  for (let sheetIndex = 0; sheetIndex < sheets.length; sheetIndex += 1) {
    const sheet = sheets[sheetIndex];
    const width = sheet.getLastColumn();
    if (width === 0) continue;

    const headers = sheet.getRange(1, 1, 1, width).getDisplayValues()[0]
      .map(function (header) {
        return String(header).trim().toLowerCase().replace(/[^a-z]/g, "");
      });
    const columns = {
      nama: headers.indexOf("nama"),
      whatsapp: headers.indexOf("whatsapp"),
      kehadiran: headers.indexOf("kehadiran"),
      jumlah: headers.indexOf("jumlah"),
      ucapan: headers.indexOf("ucapan")
    };

    if (REQUIRED_HEADERS.every(function (header) {
      return columns[header] !== -1;
    })) {
      return { sheet: sheet, columns: columns, width: width };
    }
  }

  throw new Error("Header Nama, Whatsapp, Kehadiran, Jumlah, dan Ucapan tidak ditemukan.");
}

function createResponse_(payload) {
  const serializedPayload = JSON.stringify(payload).replace(/</g, "\\u003c");
  const html = "<!doctype html><html><body><script>" +
    "window.parent.postMessage(" + serializedPayload + ", '*');" +
    "</script></body></html>";

  return HtmlService.createHtmlOutput(html)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
