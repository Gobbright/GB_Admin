const router = require("express").Router();
const Attendance = require("../models/Attendance");
const Employee = require("../models/Employee");
const ExcelJS = require("exceljs");
const UserAccount = require("../models/UserAccount");
const { readAuthToken } = require("../utils/authToken");

// Simple in-memory cache for /all endpoint (5-minute TTL)
const responseCache = {
  data: null,
  timestamp: 0,
  TTL: 5 * 60 * 1000,
  get() {
    if (Date.now() - this.timestamp < this.TTL && this.data) {
      return this.data;
    }
    return null;
  },
  set(data) {
    this.data = data;
    this.timestamp = Date.now();
  },
};

function getTodayIST() {
  const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  return ist.toISOString().split("T")[0];
}

function minutesBetween(start, end) {
  if (!start || !end) return 0;
  return Math.max(0, Math.round((new Date(end) - new Date(start)) / 60000));
}

function workMinutes(record) {
  if (!record?.inTime) return 0;
  return Math.max(
    0,
    minutesBetween(record.inTime, record.outTime || new Date())
      - Number(record.totalBreakMinutes || 0)
      - Number(record.totalLunchMinutes || 0),
  );
}

function duration(minutes) {
  const value = Math.max(0, Math.round(minutes || 0));
  return `${Math.floor(value / 60)}h ${value % 60}m`;
}

function time(value) {
  if (!value) return "";
  return new Date(value).toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function attendanceStatus(record) {
  if (!record) return "No Data";
  if (record.isLeave) return "Leave";
  if (record.isAbsent) return "Absent";
  if (record.inTime && !record.outTime) return "Active";
  if (record.inTime) return "Present";
  return "No Data";
}

function attendanceActor(req, res) {
  const actor = readAuthToken(req);
  if (!actor) {
    res.status(401).json({ success: false, message: "Please sign in again." });
    return null;
  }
  return actor;
}

function attendanceActorId(actor = {}) {
  return String(actor.employeeId || actor.userId || "").trim().toUpperCase();
}

function canViewAllAttendance(actor = {}) {
  return actor.role === "super_admin"
    || (actor.role === "admin" && ["admin", "hr", "administrative"].includes(actor.adminType || ""));
}

async function scopedEmployeeIds(actor, requestedIds) {
  if (canViewAllAttendance(actor)) return requestedIds;
  if (actor.role === "employee") return [attendanceActorId(actor)];
  if (actor.role === "admin" && actor.adminType === "manager" && actor.department) {
    const accounts = await UserAccount.find({
      department: actor.department,
      status: "active",
    }).select("employeeId userId").lean();
    const allowed = new Set(accounts.map((account) => attendanceActorId(account)).filter(Boolean));
    return requestedIds.length ? requestedIds.filter((id) => allowed.has(id)) : [...allowed];
  }
  return [];
}

async function getOrCreateRecord(employeeId, date) {
  const employee = await Employee.findOne({ employeeId });
  if (!employee) return null;
  return Attendance.findOneAndUpdate(
    { employeeId, date },
    { $setOnInsert: { employeeName: employee.name, position: employee.position } },
    { upsert: true, new: true }
  );
}

// ── Check In ──
router.post("/checkin", async (req, res) => {
  try {
    const { employeeId } = req.body;
    const date = getTodayIST();
    const record = await getOrCreateRecord(employeeId, date);
    if (!record) return res.status(404).json({ success: false, message: "Employee not found." });
    if (record.inTime) return res.status(400).json({ success: false, message: "Already checked in." });
    record.inTime = new Date();
    await record.save();
    return res.json({ success: true, record });
  } catch (e) { return res.status(500).json({ success: false, message: e.message }); }
});

// ── Check Out ──
router.post("/checkout", async (req, res) => {
  try {
    const { employeeId } = req.body;
    const date = getTodayIST();
    const record = await Attendance.findOne({ employeeId, date });
    if (!record?.inTime) return res.status(400).json({ success: false, message: "Not checked in." });
    if (record.outTime) return res.status(400).json({ success: false, message: "Already checked out." });
    const openBreak = record.breaks.findIndex(b => b.start && !b.end);
    if (openBreak !== -1) { record.breaks[openBreak].end = new Date(); record.markModified("breaks"); }
    let totalBreak = 0;
    record.breaks.forEach(b => { if (b.start && b.end) totalBreak += (new Date(b.end) - new Date(b.start)) / 60000; });
    if (record.lunchInTime && !record.lunchOutTime) { record.lunchOutTime = new Date(); }
    if (record.lunchInTime && record.lunchOutTime) {
      record.totalLunchMinutes = Math.round((new Date(record.lunchOutTime) - new Date(record.lunchInTime)) / 60000);
    }
    record.outTime = new Date();
    record.totalBreakMinutes = Math.round(totalBreak);
    await record.save();
    return res.json({ success: true, record });
  } catch (e) { return res.status(500).json({ success: false, message: e.message }); }
});

// ── Break Start ──
router.post("/break-start", async (req, res) => {
  try {
    const { employeeId } = req.body;
    const date = getTodayIST();
    const record = await Attendance.findOne({ employeeId, date });
    if (!record?.inTime) return res.status(400).json({ success: false, message: "Not checked in." });
    if (record.outTime) return res.status(400).json({ success: false, message: "Already checked out." });
    if (record.breaks.some(b => b.start && !b.end)) return res.status(400).json({ success: false, message: "Break already active." });
    record.breaks.push({ start: new Date() });
    await record.save();
    return res.json({ success: true, record });
  } catch (e) { return res.status(500).json({ success: false, message: e.message }); }
});

// ── Break End ──
router.post("/break-end", async (req, res) => {
  try {
    const { employeeId } = req.body;
    const date = getTodayIST();
    const record = await Attendance.findOne({ employeeId, date });
    const idx = record?.breaks?.findIndex(b => b.start && !b.end);
    if (idx === -1 || idx === undefined) return res.status(400).json({ success: false, message: "No active break." });
    record.breaks[idx].end = new Date();
    record.markModified("breaks");
    await record.save();
    return res.json({ success: true, record });
  } catch (e) { return res.status(500).json({ success: false, message: e.message }); }
});

// ── Lunch In ──
router.post("/lunch-in", async (req, res) => {
  try {
    const { employeeId } = req.body;
    const date = getTodayIST();
    const record = await Attendance.findOne({ employeeId, date });
    if (!record?.inTime) return res.status(400).json({ success: false, message: "Not checked in." });
    if (record.outTime) return res.status(400).json({ success: false, message: "Already checked out." });
    if (record.lunchInTime) return res.status(400).json({ success: false, message: "Lunch already started." });
    if (record.breaks.some(b => b.start && !b.end)) return res.status(400).json({ success: false, message: "End break before starting lunch." });
    record.lunchInTime = new Date();
    await record.save();
    return res.json({ success: true, record });
  } catch (e) { return res.status(500).json({ success: false, message: e.message }); }
});

// ── Lunch Out ──
router.post("/lunch-out", async (req, res) => {
  try {
    const { employeeId } = req.body;
    const date = getTodayIST();
    const record = await Attendance.findOne({ employeeId, date });
    if (!record?.lunchInTime) return res.status(400).json({ success: false, message: "Lunch not started." });
    if (record.lunchOutTime) return res.status(400).json({ success: false, message: "Lunch already ended." });
    record.lunchOutTime = new Date();
    record.totalLunchMinutes = Math.round((new Date(record.lunchOutTime) - new Date(record.lunchInTime)) / 60000);
    await record.save();
    return res.json({ success: true, record });
  } catch (e) { return res.status(500).json({ success: false, message: e.message }); }
});

// ── Field Work In ──
router.post("/field-work-in", async (req, res) => {
  try {
    const { employeeId } = req.body;
    const date = getTodayIST();
    const record = await getOrCreateRecord(employeeId, date);
    if (!record) return res.status(404).json({ success: false, message: "Employee not found." });
    record.fieldWorkInTime = new Date();
    await record.save();
    return res.json({ success: true, record });
  } catch (e) { return res.status(500).json({ success: false, message: e.message }); }
});

// ── Field Work Out ──
router.post("/field-work-out", async (req, res) => {
  try {
    const { employeeId } = req.body;
    const date = getTodayIST();
    const record = await Attendance.findOne({ employeeId, date });
    if (!record?.fieldWorkInTime) return res.status(400).json({ success: false, message: "Field work not started." });
    record.fieldWorkOutTime = new Date();
    await record.save();
    return res.json({ success: true, record });
  } catch (e) { return res.status(500).json({ success: false, message: e.message }); }
});

// ── Shoot Work In ──
router.post("/shoot-work-in", async (req, res) => {
  try {
    const { employeeId } = req.body;
    const date = getTodayIST();
    const record = await getOrCreateRecord(employeeId, date);
    if (!record) return res.status(404).json({ success: false, message: "Employee not found." });
    record.shootWorkInTime = new Date();
    await record.save();
    return res.json({ success: true, record });
  } catch (e) { return res.status(500).json({ success: false, message: e.message }); }
});

// ── Shoot Work Out ──
router.post("/shoot-work-out", async (req, res) => {
  try {
    const { employeeId } = req.body;
    const date = getTodayIST();
    const record = await Attendance.findOne({ employeeId, date });
    if (!record?.shootWorkInTime) return res.status(400).json({ success: false, message: "Shoot work not started." });
    record.shootWorkOutTime = new Date();
    await record.save();
    return res.json({ success: true, record });
  } catch (e) { return res.status(500).json({ success: false, message: e.message }); }
});

// ── Personal attendance summary ──
router.get("/personal/:employeeId", async (req, res) => {
  try {
    const employeeId = String(req.params.employeeId || "").toUpperCase();
    const records = await Attendance.find({ employeeId });

    const summary = {
      presentDays: records.filter(r => !r.isAbsent && !r.isLeave).length,
      absentDays: records.filter(r => r.isAbsent).length,
      leaveDays: records.filter(r => r.isLeave).length,
      totalDays: records.length,
    };

    return res.json({ success: true, summary, records: records.slice(-30) });
  } catch (e) { return res.status(500).json({ success: false, message: e.message }); }
});

// ── Daily attendance for manager ──
router.get("/daily", async (req, res) => {
  try {
    const today = getTodayIST();
    const records = await Attendance.find({ date: today });

    const stats = {
      presentCount: records.filter(r => !r.isAbsent && !r.isLeave).length,
      absentCount: records.filter(r => r.isAbsent).length,
      leaveCount: records.filter(r => r.isLeave).length,
      totalCount: records.length,
    };

    return res.json({
      success: true,
      date: today,
      ...stats,
      records: records.map(r => ({
        employeeId: r.employeeId,
        employeeName: r.employeeName,
        status: r.isAbsent ? "absent" : r.isLeave ? "leave" : "present",
        checkInTime: r.inTime,
        checkOutTime: r.outTime,
      }))
    });
  } catch (e) { return res.status(500).json({ success: false, message: e.message }); }
});

// ── Today's record ──
router.get("/today/:employeeId", async (req, res) => {
  try {
    const record = await Attendance.findOne({ employeeId: req.params.employeeId, date: getTodayIST() });
    return res.json({ success: true, record: record || null });
  } catch (e) { return res.status(500).json({ success: false, message: e.message }); }
});

// ── All records (owner) - with caching & pagination ──
router.get("/all", async (req, res) => {
  try {
    // Check cache first
    const cached = responseCache.get();
    if (cached) {
      return res.json({ success: true, records: cached });
    }

    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 100));
    const skip = (page - 1) * limit;

    // Build query filters
    const query = {};
    if (req.query.date && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)) {
      query.date = req.query.date;
    }
    if (req.query.employeeId) {
      query.employeeId = req.query.employeeId.toUpperCase();
    }

    // Execute optimized query
    const records = await Attendance.find(query)
      .select("employeeId employeeName position date isAbsent isLeave inTime outTime totalBreakMinutes totalLunchMinutes")
      .sort({ date: -1, employeeId: 1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await Attendance.countDocuments(query);

    // Cache only if no filters (full dataset)
    if (!req.query.date && !req.query.employeeId) {
      responseCache.set(records);
    }

    return res.json({
      success: true,
      records,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (e) {
    return res.status(500).json({ success: false, message: e.message });
  }
});

// ── Fast summary endpoint ──
router.get("/summary/:date", async (req, res) => {
  try {
    const { date } = req.params;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ success: false, message: "Invalid date format (YYYY-MM-DD)" });
    }

    const records = await Attendance.find({ date })
      .select("isAbsent isLeave inTime outTime totalBreakMinutes totalLunchMinutes")
      .lean();

    const stats = {
      date,
      total: records.length,
      present: records.filter((a) => a.inTime && a.outTime).length,
      active: records.filter((a) => a.inTime && !a.outTime).length,
      absent: records.filter((a) => a.isAbsent).length,
      leave: records.filter((a) => a.isLeave).length,
    };

    res.json({ success: true, stats });
  } catch (e) {
    return res.status(500).json({ success: false, message: e.message });
  }
});

// ── Monthly summary endpoint ──
router.get("/monthly/:month", async (req, res) => {
  try {
    const { month } = req.params;
    if (!/^\d{4}-\d{2}$/.test(month)) {
      return res.status(400).json({ success: false, message: "Invalid month format (YYYY-MM)" });
    }

    const records = await Attendance.find({ date: { $regex: `^${month}` } })
      .select("employeeId employeeName position isAbsent isLeave inTime outTime totalBreakMinutes totalLunchMinutes")
      .lean();

    const grouped = {};
    records.forEach((record) => {
      if (!grouped[record.employeeId]) {
        grouped[record.employeeId] = {
          employeeId: record.employeeId,
          employeeName: record.employeeName,
          position: record.position,
          presentDays: 0,
          absentDays: 0,
          leaveDays: 0,
          totalWorkMinutes: 0,
          daysWorked: 0,
        };
      }

      if (record.isAbsent) {
        grouped[record.employeeId].absentDays += 1;
      } else if (record.isLeave) {
        grouped[record.employeeId].leaveDays += 1;
      } else if (record.inTime) {
        grouped[record.employeeId].presentDays += 1;
        grouped[record.employeeId].daysWorked += 1;
        const work = record.outTime
          ? Math.max(
              0,
              Math.round(
                (new Date(record.outTime) - new Date(record.inTime)) / 60000
                  - Number(record.totalBreakMinutes || 0)
                  - Number(record.totalLunchMinutes || 0),
              ),
            )
          : 0;
        grouped[record.employeeId].totalWorkMinutes += work;
      }
    });

    const data = Object.values(grouped).sort((a, b) => a.employeeId.localeCompare(b.employeeId));

    res.json({ success: true, month, employees: data });
  } catch (e) {
    return res.status(500).json({ success: false, message: e.message });
  }
});

router.post("/export", async (req, res) => {
  try {
    const actor = attendanceActor(req, res);
    if (!actor) return;
    const requestedEmployeeIds = Array.isArray(req.body?.employeeIds)
      ? [...new Set(req.body.employeeIds.map((id) => String(id || "").trim()).filter(Boolean))].slice(0, 5000)
      : [];
    const employeeIds = await scopedEmployeeIds(actor, requestedEmployeeIds);
    if (!employeeIds.length && !canViewAllAttendance(actor)) {
      return res.status(403).json({ success: false, message: "No attendance records are available for your access." });
    }
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(req.body?.date || "")) ? String(req.body.date) : "";
    const month = /^\d{4}-\d{2}$/.test(String(req.body?.month || "")) ? String(req.body.month) : "";
    if (!date && !month) return res.status(400).json({ success: false, message: "Choose an export date or month." });

    const employeeFilter = employeeIds.length ? { employeeId: { $in: employeeIds } } : {};
    const [employees, records] = await Promise.all([
      Employee.find(employeeFilter, "employeeId name position department").sort({ employeeId: 1 }).lean(),
      Attendance.find({
        ...employeeFilter,
        date: date || { $regex: `^${month}` },
      }).sort({ date: 1, employeeId: 1 }).lean(),
    ]);
    const workbook = new ExcelJS.Workbook();

    if (month) {
      const worksheet = workbook.addWorksheet("Monthly Summary");
      worksheet.columns = [
        { header: "Employee ID", key: "employeeId", width: 18 },
        { header: "Employee Name", key: "employeeName", width: 28 },
        { header: "Position", key: "position", width: 24 },
        { header: "Present", key: "present", width: 12 },
        { header: "Absent", key: "absent", width: 12 },
        { header: "Leave", key: "leave", width: 12 },
        { header: "Days Worked", key: "daysWorked", width: 15 },
        { header: "Total Work Hours", key: "totalWork", width: 20 },
        { header: "Average Daily Hours", key: "averageWork", width: 22 },
      ];
      const recordsByEmployee = new Map();
      records.forEach((record) => {
        if (!recordsByEmployee.has(record.employeeId)) recordsByEmployee.set(record.employeeId, []);
        recordsByEmployee.get(record.employeeId).push(record);
      });
      employees.forEach((employee) => {
        const employeeRecords = recordsByEmployee.get(employee.employeeId) || [];
        const worked = employeeRecords.filter((record) => record.inTime && !record.isAbsent && !record.isLeave);
        const totalMinutes = worked.reduce((sum, record) => sum + workMinutes(record), 0);
        worksheet.addRow({
          employeeId: employee.employeeId,
          employeeName: employee.name,
          position: employee.position,
          present: worked.length,
          absent: employeeRecords.filter((record) => record.isAbsent).length,
          leave: employeeRecords.filter((record) => record.isLeave).length,
          daysWorked: worked.length,
          totalWork: duration(totalMinutes),
          averageWork: duration(totalMinutes / Math.max(1, worked.length)),
        });
      });
      worksheet.autoFilter = { from: "A1", to: "I1" };
      worksheet.views = [{ state: "frozen", ySplit: 1 }];
      worksheet.getRow(1).font = { bold: true };
    } else {
      const worksheet = workbook.addWorksheet("Attendance");
      worksheet.columns = [
        { header: "Date", key: "date", width: 14 },
        { header: "Employee ID", key: "employeeId", width: 18 },
        { header: "Employee Name", key: "employeeName", width: 28 },
        { header: "Position", key: "position", width: 24 },
        { header: "Department", key: "department", width: 22 },
        { header: "Status", key: "status", width: 14 },
        { header: "In Time", key: "inTime", width: 16 },
        { header: "Out Time", key: "outTime", width: 16 },
        { header: "Field In", key: "fieldIn", width: 16 },
        { header: "Field Out", key: "fieldOut", width: 16 },
        { header: "Shoot In", key: "shootIn", width: 16 },
        { header: "Shoot Out", key: "shootOut", width: 16 },
        { header: "Break", key: "breakTime", width: 14 },
        { header: "Lunch", key: "lunchTime", width: 14 },
        { header: "Work Time", key: "workTime", width: 16 },
      ];
      const recordByEmployee = new Map(records.map((record) => [record.employeeId, record]));
      employees.forEach((employee) => {
        const record = recordByEmployee.get(employee.employeeId);
        worksheet.addRow({
          date,
          employeeId: employee.employeeId,
          employeeName: record?.employeeName || employee.name,
          position: record?.position || employee.position,
          department: employee.department || "",
          status: attendanceStatus(record),
          inTime: time(record?.inTime),
          outTime: time(record?.outTime),
          fieldIn: time(record?.fieldWorkInTime),
          fieldOut: time(record?.fieldWorkOutTime),
          shootIn: time(record?.shootWorkInTime),
          shootOut: time(record?.shootWorkOutTime),
          breakTime: duration(record?.totalBreakMinutes),
          lunchTime: duration(record?.totalLunchMinutes),
          workTime: duration(workMinutes(record)),
        });
      });
      worksheet.autoFilter = { from: "A1", to: "O1" };
      worksheet.views = [{ state: "frozen", ySplit: 1 }];
      worksheet.getRow(1).font = { bold: true };
    }

    const filename = `attendance-${date || month}.xlsx`;
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

router.post("/payroll-export", async (req, res) => {
  try {
    const actor = attendanceActor(req, res);
    if (!actor) return;
    if (!canViewAllAttendance(actor)) {
      return res.status(403).json({ success: false, message: "You do not have permission to export payroll." });
    }
    const month = /^\d{4}-\d{2}$/.test(String(req.body?.month || "")) ? String(req.body.month) : "";
    const employeeIds = Array.isArray(req.body?.employeeIds)
      ? [...new Set(req.body.employeeIds.map((id) => String(id || "").trim()).filter(Boolean))].slice(0, 5000)
      : [];
    if (!month) return res.status(400).json({ success: false, message: "Choose a payroll month." });
    const employeeFilter = employeeIds.length ? { employeeId: { $in: employeeIds } } : {};
    const [employees, records] = await Promise.all([
      Employee.find(employeeFilter, "employeeId name position department salary").sort({ employeeId: 1 }).lean(),
      Attendance.find({ ...employeeFilter, date: { $regex: `^${month}` } }).lean(),
    ]);
    const recordsByEmployee = new Map();
    records.forEach((record) => {
      if (!recordsByEmployee.has(record.employeeId)) recordsByEmployee.set(record.employeeId, []);
      recordsByEmployee.get(record.employeeId).push(record);
    });

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Payroll");
    worksheet.columns = [
      { header: "Month", key: "month", width: 12 },
      { header: "Employee ID", key: "employeeId", width: 18 },
      { header: "Employee Name", key: "employeeName", width: 28 },
      { header: "Position", key: "position", width: 24 },
      { header: "Department", key: "department", width: 22 },
      { header: "Present", key: "present", width: 12 },
      { header: "Absent", key: "absent", width: 12 },
      { header: "Leave", key: "leave", width: 12 },
      { header: "Basic Salary", key: "basicSalary", width: 18 },
      { header: "Deduction", key: "deduction", width: 16 },
      { header: "Net Salary", key: "netSalary", width: 18 },
    ];
    employees.forEach((employee) => {
      const employeeRecords = recordsByEmployee.get(employee.employeeId) || [];
      const present = employeeRecords.filter((record) => record.inTime && !record.isAbsent && !record.isLeave).length;
      const absent = employeeRecords.filter((record) => record.isAbsent).length;
      const leave = employeeRecords.filter((record) => record.isLeave).length;
      const basicSalary = Number(employee.salary) || 20000;
      const deduction = Math.round(absent * (basicSalary / 26));
      worksheet.addRow({
        month,
        employeeId: employee.employeeId,
        employeeName: employee.name,
        position: employee.position,
        department: employee.department,
        present,
        absent,
        leave,
        basicSalary,
        deduction,
        netSalary: Math.max(0, Math.round(basicSalary - deduction)),
      });
    });
    worksheet.getRow(1).font = { bold: true };
    worksheet.autoFilter = { from: "A1", to: "K1" };
    worksheet.views = [{ state: "frozen", ySplit: 1 }];
    ["I", "J", "K"].forEach((column) => {
      worksheet.getColumn(column).numFmt = '"Rs." #,##0';
    });
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="payroll-${month}.xlsx"`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// ── All employees list ──
router.get("/employees-list", async (req, res) => {
  try {
    const Employee = require("../models/Employee");
    const UserAccount = require("../models/UserAccount");
    const [employees, accounts] = await Promise.all([
      Employee.find({}, "employeeId name position department status").sort("employeeId").lean(),
      UserAccount.find({}, "employeeId userId profileImage role adminType category department team status").lean(),
    ]);
    const accountByEmployeeId = new Map(
      accounts
        .filter((account) => account.employeeId || account.userId)
        .map((account) => [account.employeeId || account.userId, account]),
    );
    const merged = employees.map((employee) => ({
      ...employee,
      ...(accountByEmployeeId.get(employee.employeeId) || {}),
      employeeId: employee.employeeId,
      name: employee.name,
      position: employee.position,
      department: employee.department || accountByEmployeeId.get(employee.employeeId)?.department || "",
      status: accountByEmployeeId.get(employee.employeeId)?.status || employee.status || "active",
    }));
    return res.json({ success: true, employees: merged });
  } catch (e) { return res.status(500).json({ success: false, message: e.message }); }
});

// ── Employee's all records ──
router.get("/employee/:employeeId", async (req, res) => {
  try {
    const records = await Attendance.find({ employeeId: req.params.employeeId }).sort({ date: -1 });
    return res.json({ success: true, records });
  } catch (e) { return res.status(500).json({ success: false, message: e.message }); }
});

// ── Delete a record ──
router.delete("/:id", async (req, res) => {
  try {
    await Attendance.findByIdAndDelete(req.params.id);
    return res.json({ success: true });
  } catch (e) { return res.status(500).json({ success: false, message: e.message }); }
});

// ── Manual absent trigger (owner use / testing) ──
router.post("/mark-absent-now", async (req, res) => {
  try {
    const { markAbsentToday } = require("../jobs/markAbsent");
    await markAbsentToday();
    return res.json({ success: true, message: "Absent marking done." });
  } catch (e) { return res.status(500).json({ success: false, message: e.message }); }
});

// ── Manager's team attendance (for today or specific date) ──
router.get("/manager/team-attendance/:managerId", async (req, res) => {
  try {
    const UserAccount = require("../models/UserAccount");
    const date = req.query.date || getTodayIST();

    const manager = await UserAccount.findOne({ userId: req.params.managerId });
    if (!manager) return res.status(404).json({ success: false, message: "Manager not found." });

    let query = {};
    if (Number(manager.category || 4) <= 2) {
      query = {};
    } else {
      query = { team: manager.team };
    }

    const teamMembers = await UserAccount.find(query)
      .select("userId name employeeId category team department role")
      .sort("name");

    const attendanceData = await Promise.all(
      teamMembers.map(async (member) => {
        const record = await Attendance.findOne({ employeeId: member.employeeId, date });
        return {
          userId: member.userId,
          employeeId: member.employeeId,
          name: member.name,
          department: member.department,
          team: member.team,
          category: member.category,
          date,
          record: record || null,
          status: !record ? "No Data" : record.isLeave ? "Leave" : record.isAbsent ? "Absent" : record.inTime && !record.outTime ? "Active" : record.inTime ? "Present" : "No Data",
        };
      })
    );

    return res.json({ success: true, attendanceData, managerCategory: manager.category });
  } catch (e) { return res.status(500).json({ success: false, message: e.message }); }
});

// ── Employee's attendance history (for modal view) ──
router.get("/history/:employeeId", async (req, res) => {
  try {
    const days = req.query.days || 30;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    const startDateIST = startDate.toISOString().split("T")[0];

    const records = await Attendance.find({
      employeeId: req.params.employeeId,
      date: { $gte: startDateIST },
    }).sort({ date: -1 });

    return res.json({ success: true, records });
  } catch (e) { return res.status(500).json({ success: false, message: e.message }); }
});

module.exports = router;
