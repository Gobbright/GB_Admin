function normalizedPhone(value) {
  const digits = String(value || "").replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function rowDuplicateKeys(row) {
  const phone = normalizedPhone(row.phone);
  return phone.length === 10 ? [`phone:${phone}`] : [];
}

function validateRow(row) {
  const errors = [];
  const phone = normalizedPhone(row.phone);

  if (phone.length !== 10) errors.push("Contact number must contain exactly 10 digits.");
  return errors;
}

export async function validateLeadImportRows(rows, onProgress) {
  const knownKeys = new Set();
  const errors = [];

  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index];
    const rowErrors = validateRow(row);
    const keys = rowDuplicateKeys(row);
    const duplicateKey = keys.find((key) => knownKeys.has(key));
    if (duplicateKey) {
      rowErrors.push("Duplicate contact number exists in this Excel file.");
    }
    if (!rowErrors.length) keys.forEach((key) => knownKeys.add(key));
    if (rowErrors.length) {
      errors.push({
        index,
        rowNumber: row.importRowNumber,
        messages: rowErrors,
        message: rowErrors.join(" "),
      });
    }

    onProgress?.(index + 1, rows.length);
    if ((index + 1) % 25 === 0) await new Promise((resolve) => setTimeout(resolve, 0));
  }

  return errors;
}

export function remainingLeadImportRows(rows, data) {
  const issuesByIndex = new Map();
  (data.failed || []).forEach((item) => {
    issuesByIndex.set(item.index, {
      validationErrors: item.messages || [item.message],
      duplicateMessages: [],
      importStatus: "invalid",
    });
  });
  (data.duplicates || []).forEach((item) => {
    issuesByIndex.set(item.index, {
      validationErrors: [],
      duplicateMessages: item.messages || [item.message],
      importStatus: "duplicate",
    });
  });
  return rows.flatMap((row, index) => {
    const issue = issuesByIndex.get(index);
    return issue ? [{ ...row, ...issue }] : [];
  });
}
