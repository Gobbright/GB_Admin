const router = require("express").Router();
const ExcelJS = require("exceljs");
const PDFDocument = require("pdfkit");
const SalesTarget = require("../models/SalesTarget");

function getEmployeeId(req) {
  return String(req.headers["x-user-id"] || req.query.employeeId || "").trim().toUpperCase();
}

function monthRange(monthValue = "") {
  const month = /^\d{4}-\d{2}$/.test(String(monthValue)) ? String(monthValue) : new Date().toISOString().slice(0, 7);
  const [yearText, monthText] = month.split("-");
  const year = Number(yearText);
  const monthIndex = Number(monthText) - 1;
  const fromDate = new Date(Date.UTC(year, monthIndex, 1)).toISOString().slice(0, 10);
  const toDate = new Date(Date.UTC(year, monthIndex + 1, 0)).toISOString().slice(0, 10);
  return { month, year, fromDate, toDate };
}

function targetRows(targets = []) {
  return targets.map((target, index) => {
    const targetValue = Number(target.targetValue || target.targetAmount || 0);
    const achieved = Number(target.achievedAmount || 0);
    const percentage = targetValue > 0 ? Math.round((achieved / targetValue) * 100) : 0;
    return {
      sno: index + 1,
      employeeId: target.employeeId || target.assigneeId || "",
      employeeName: target.employeeName || target.executive || "",
      targetType: target.targetType || "Converted",
      month: target.month || "",
      fromDate: target.fromDate ? new Date(target.fromDate).toISOString().slice(0, 10) : "",
      toDate: target.toDate ? new Date(target.toDate).toISOString().slice(0, 10) : "",
      targetValue,
      achieved,
      percentage,
      status: target.status || "",
      notes: target.notes || "",
    };
  });
}

// Export all targets to Excel. Keep this before /:employeeId route.
router.get("/export", async (req, res) => {
  try {
    const targets = await SalesTarget.find().sort({ month: -1, employeeName: 1 }).lean();
    const rows = targetRows(targets);
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Sales Targets");
    worksheet.columns = [
      { header: "S.No", key: "sno", width: 8 },
      { header: "Employee ID", key: "employeeId", width: 16 },
      { header: "Employee", key: "employeeName", width: 22 },
      { header: "Target Type", key: "targetType", width: 16 },
      { header: "Month", key: "month", width: 12 },
      { header: "From Date", key: "fromDate", width: 14 },
      { header: "To Date", key: "toDate", width: 14 },
      { header: "Target", key: "targetValue", width: 12 },
      { header: "Completed", key: "achieved", width: 12 },
      { header: "Achievement %", key: "percentage", width: 14 },
      { header: "Status", key: "status", width: 14 },
      { header: "Notes", key: "notes", width: 28 },
    ];
    rows.forEach((row) => worksheet.addRow(row));
    worksheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    worksheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF171717" } };
    worksheet.views = [{ state: "frozen", ySplit: 1 }];
    worksheet.autoFilter = { from: "A1", to: "L1" };

    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="sales-targets-${new Date().toISOString().slice(0, 10)}.xlsx"`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Export all targets to PDF. Keep this before /:employeeId route.
router.get("/export-pdf", async (req, res) => {
  try {
    const targets = await SalesTarget.find().sort({ month: -1, employeeName: 1 }).lean();
    const rows = targetRows(targets);
    const doc = new PDFDocument({ margin: 24, size: "A4", layout: "landscape" });
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="sales-targets-${new Date().toISOString().slice(0, 10)}.pdf"`);
    doc.pipe(res);

    doc.fontSize(18).font("Helvetica-Bold").fillColor("#171717").text("Sales Targets Report", { align: "center" });
    doc.moveDown(0.5);
    doc.fontSize(9).font("Helvetica").fillColor("#555").text(`Generated: ${new Date().toLocaleString("en-IN")}`, { align: "right" });
    doc.moveDown(0.8);

    const columns = [
      ["Employee", 110],
      ["Month", 58],
      ["Target", 48],
      ["Done", 44],
      ["%", 36],
      ["Status", 70],
      ["Notes", 190],
    ];
    const startX = doc.x;
    let y = doc.y;

    function drawHeader() {
      let x = startX;
      doc.font("Helvetica-Bold").fontSize(8).fillColor("#ffffff");
      columns.forEach(([label, width]) => {
        doc.rect(x, y, width, 18).fill("#171717");
        doc.fillColor("#ffffff").text(label, x + 4, y + 5, { width: width - 8, ellipsis: true });
        x += width;
      });
      y += 18;
    }

    drawHeader();
    doc.font("Helvetica").fontSize(8).fillColor("#171717");
    rows.forEach((row) => {
      if (y > doc.page.height - 48) {
        doc.addPage();
        y = doc.y;
        drawHeader();
      }
      const values = [
        row.employeeName || row.employeeId || "-",
        row.month || "-",
        String(row.targetValue || 0),
        String(row.achieved || 0),
        `${row.percentage || 0}%`,
        row.status || "-",
        row.notes || "-",
      ];
      let x = startX;
      const rowHeight = 24;
      values.forEach((value, index) => {
        const width = columns[index][1];
        doc.rect(x, y, width, rowHeight).strokeColor("#dddddd").stroke();
        doc.fillColor("#171717").text(value, x + 4, y + 6, { width: width - 8, height: rowHeight - 8, ellipsis: true });
        x += width;
      });
      y += rowHeight;
    });
    if (!rows.length) {
      doc.fontSize(11).fillColor("#777").text("No targets found.", startX, y + 12);
    }
    doc.end();
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get target for employee
router.get("/:employeeId", async (req, res) => {
  try {
    const employeeId = String(req.params.employeeId || "").trim().toUpperCase();
    const target = await SalesTarget.findOne({ employeeId }).lean();
    
    if (!target) {
      return res.json({ success: false, message: "No target assigned" });
    }

    res.json({ success: true, target });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Get all targets (for manager/admin)
router.get("/", async (req, res) => {
  try {
    const targets = await SalesTarget.find().sort({ createdAt: -1 }).lean();
    res.json({ success: true, targets });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Create or update target (admin only)
router.post("/", async (req, res) => {
  try {
    const { employeeId, employeeName, targetAmount, month, notes } = req.body;
    const range = monthRange(month);

    if (!employeeId || !employeeName || !targetAmount) {
      return res.status(400).json({ 
        success: false, 
        message: "Employee ID, name, and target amount required" 
      });
    }

    const target = await SalesTarget.findOneAndUpdate(
      { employeeId: employeeId.toUpperCase(), targetType: "Converted", month: range.month },
      {
        employeeId: employeeId.toUpperCase(),
        assigneeId: employeeId.toUpperCase(),
        employeeName,
        executive: employeeName,
        targetType: "Converted",
        targetValue: Number(targetAmount),
        targetAmount: Number(targetAmount),
        month: range.month,
        year: range.year,
        fromDate: range.fromDate,
        toDate: range.toDate,
        notes,
        assignedAt: new Date(),
        status: "in_progress",
      },
      { upsert: true, new: true }
    );

    res.json({ success: true, target });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Update achieved amount
router.patch("/:employeeId", async (req, res) => {
  try {
    const employeeId = String(req.params.employeeId || "").trim().toUpperCase();
    const { achievedAmount } = req.body;

    const target = await SalesTarget.findOneAndUpdate(
      { employeeId },
      { achievedAmount: Number(achievedAmount) },
      { new: true }
    );

    if (!target) {
      return res.status(404).json({ success: false, message: "Target not found" });
    }

    res.json({ success: true, target });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Delete target
router.delete("/:employeeId", async (req, res) => {
  try {
    const employeeId = String(req.params.employeeId || "").trim().toUpperCase();
    
    await SalesTarget.findOneAndDelete({ employeeId });
    res.json({ success: true, message: "Target deleted" });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

module.exports = router;
