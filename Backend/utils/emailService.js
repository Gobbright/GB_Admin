const nodemailer = require("nodemailer");

const fromAddress = process.env.MAIL_USER || "gobright.growth@gmail.com";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: fromAddress,
    pass: String(process.env.MAIL_PASS || "").trim(),
  },
});

function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatDate(value) {
  if (!value) return "Not set";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function brandTemplate({
  title,
  eyebrow = "GoBright Admin",
  greeting = "Team Member",
  intro = "",
  rows = [],
  cta = "",
  ctaUrl = "",
  footer = "Regards, GoBright Admin",
}) {
  const rowHtml = rows
    .filter((row) => row?.label || row?.value)
    .map((row) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #f1f5f9;color:#64748b;font-size:13px;font-weight:700;">${escapeHtml(row.label)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #f1f5f9;color:#0f172a;font-size:13px;font-weight:800;">${escapeHtml(row.value || "-")}</td>
      </tr>
    `).join("");

  return `
    <!doctype html>
    <html>
      <body style="margin:0;background:#f4f7fb;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f7fb;padding:24px 12px;">
          <tr>
            <td align="center">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;overflow:hidden;border-radius:22px;background:#ffffff;box-shadow:0 16px 48px rgba(15,23,42,0.14);">
                <tr>
                  <td style="background:linear-gradient(135deg,#e32028 0%,#ff7a18 48%,#2563eb 100%);padding:28px 24px;color:#ffffff;">
                    <p style="margin:0 0 8px;font-size:12px;font-weight:900;letter-spacing:.16em;text-transform:uppercase;">${escapeHtml(eyebrow)}</p>
                    <h1 style="margin:0;font-size:26px;line-height:1.2;font-weight:900;">${escapeHtml(title)}</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding:24px;">
                    <p style="margin:0 0 12px;font-size:16px;font-weight:800;">Dear ${escapeHtml(greeting)},</p>
                    <p style="margin:0 0 18px;color:#475569;font-size:14px;line-height:1.7;font-weight:600;">${escapeHtml(intro)}</p>
                    ${rowHtml ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e2e8f0;border-radius:16px;overflow:hidden;background:#ffffff;">${rowHtml}</table>` : ""}
                    ${cta ? `<p style="margin:20px 0 0;">${ctaUrl ? `<a href="${escapeHtml(ctaUrl)}" style="display:inline-block;border-radius:999px;background:#0f172a;color:#ffffff;padding:12px 18px;font-size:13px;font-weight:900;text-decoration:none;">${escapeHtml(cta)}</a>` : `<span style="display:inline-block;border-radius:999px;background:#0f172a;color:#ffffff;padding:12px 18px;font-size:13px;font-weight:900;">${escapeHtml(cta)}</span>`}</p>` : ""}
                    <p style="margin:22px 0 0;color:#64748b;font-size:12px;line-height:1.6;">${escapeHtml(footer)}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
    </html>
  `;
}

async function sendMail({ to, subject, html }) {
  const recipients = Array.isArray(to)
    ? to.filter(Boolean)
    : String(to || "").split(",").map((email) => email.trim()).filter(Boolean);
  if (!recipients.length) return false;
  try {
    await transporter.sendMail({
      from: `"GoBright Admin" <${fromAddress}>`,
      to: recipients,
      subject,
      html,
    });
    return true;
  } catch (error) {
    console.error("Email send error:", error.message);
    return false;
  }
}

async function sendOtpEmail({ to, name, otp }) {
  return sendMail({
    to,
    subject: "GoBright Email Verification OTP",
    html: brandTemplate({
      title: "Email Verification",
      greeting: name || "Team Member",
      intro: "Use this OTP to verify your email address. The code is valid for 10 minutes.",
      rows: [
        { label: "OTP", value: otp },
        { label: "Valid For", value: "10 minutes" },
      ],
      cta: "Verify your email in GoBright Admin",
    }),
  });
}

async function sendWorkAssignedEmail({ to, assigneeName, assignerName, work }) {
  const completed = String(work.title || "").toLowerCase().startsWith("completed:");
  const appUrl = String(process.env.FRONTEND_URL || process.env.APP_URL || "http://localhost:5173").replace(/\/+$/, "");
  const workUrl = completed
    ? `${appUrl}/manager/workspace/work/completed-work`
    : work.assignmentType === "target"
      ? `${appUrl}/employee/workspace/work/target`
      : `${appUrl}/employee/workspace/work/my-all-work`;
  return sendMail({
    to,
    subject: completed
      ? `Work Completed - ${String(work.title).replace(/^Completed:\s*/i, "")}`
      : `New ${work.assignmentType === "target" ? "Target" : "Work"} Assigned - ${work.title}`,
    html: brandTemplate({
      title: completed ? "Assigned Work Completed" : work.assignmentType === "target" ? "New Target Assigned" : "New Work Assigned",
      greeting: assigneeName || work.assignedTo || "Team Member",
      intro: completed
        ? `${assignerName || work.assignedTo || "Employee"} completed assigned work and submitted notes.`
        : `${assignerName || work.assignedBy || "Manager"} assigned a new item to you.`,
      rows: [
        { label: "Title", value: work.title },
        { label: "Client", value: work.clientName || "-" },
        { label: "Assigned By", value: work.assignedByName || assignerName || work.assignedBy || "-" },
        { label: "Assigned To", value: work.assignedToName || assigneeName || work.assignedTo || "-" },
        { label: "Priority", value: work.priority || "medium" },
        { label: "Due Date", value: formatDate(work.dueDate) },
        { label: "Details", value: work.description || work.targetDetails || "-" },
        { label: "Images / Files", value: Array.isArray(work.attachments) && work.attachments.length ? work.attachments.join(", ") : "-" },
      ],
      cta: completed ? "Open completed work" : "Open assigned work",
      ctaUrl: workUrl,
    }),
  });
}

async function sendLeadAssignedEmail({ to, assigneeName, assignerName, lead }) {
  const appUrl = String(process.env.FRONTEND_URL || process.env.APP_URL || "http://localhost:5173").replace(/\/+$/, "");
  return sendMail({
    to,
    subject: `New Lead Assigned - ${lead.leadName || lead.companyName || "Lead"}`,
    html: brandTemplate({
      title: "New Sales Lead Assigned",
      greeting: assigneeName || lead.assignedToName || "Sales Team",
      intro: `${assignerName || lead.assignedBy || "Sales Manager"} assigned a sales lead to you.`,
      rows: [
        { label: "Lead", value: lead.leadName || lead.companyName || "-" },
        { label: "Company", value: lead.companyName || "-" },
        { label: "Contact Person", value: lead.contactPerson || "-" },
        { label: "Contact 1", value: lead.phone || lead.clientNumber || "-" },
        { label: "Contact 2", value: lead.contactNumber2 || lead.additionalContactNumber || "-" },
        { label: "Mail 1", value: lead.email || "-" },
        { label: "Mail 2", value: lead.email2 || "-" },
        { label: "City / Area", value: [lead.city, lead.areaLocality].filter(Boolean).join(" / ") || "-" },
        { label: "Address", value: lead.address || lead.fullAddress || "-" },
        { label: "Google Map", value: lead.googleMapUrl || lead.googleMapLocationLink || "-" },
        { label: "Next Meeting", value: formatDate(lead.nextMeetingDate) },
        { label: "Requirement", value: lead.requirementDetails || lead.meetingNotes || "-" },
      ],
      cta: "Check today's assigned leads",
      ctaUrl: `${appUrl}/employee/workspace/work/assigned-work`,
    }),
  });
}

async function sendLeadStatusUpdateEmail({ to, superAdminName, actorName, lead }) {
  const appUrl = String(process.env.FRONTEND_URL || process.env.APP_URL || "http://localhost:5173").replace(/\/+$/, "");
  return sendMail({
    to,
    subject: `Lead Updated - ${lead.leadName || lead.companyName || "Lead"}`,
    html: brandTemplate({
      title: "Sales Lead Updated",
      greeting: superAdminName || "Super Admin",
      intro: `${actorName || lead.assignedToName || "Sales team"} updated an assigned lead.`,
      rows: [
        { label: "Lead", value: lead.leadName || lead.companyName || "-" },
        { label: "Assigned To", value: lead.assignedToName || lead.assignedTo || "-" },
        { label: "Lead Status", value: lead.status || "-" },
        { label: "Work Status", value: lead.workStatus || "-" },
        { label: "Next Meeting", value: formatDate(lead.nextMeetingDate) },
        { label: "Latest Notes", value: lead.lastFollowUpNote || lead.meetingNotes || "-" },
      ],
      cta: "Open all leads",
      ctaUrl: `${appUrl}/super-admin/workspace/my-leads/all-leads`,
    }),
  });
}

async function sendSalesDailyReportEmail({ to, managerName, employeeName, employeeId, reportDate, summary = {}, changedLead, content }) {
  const appUrl = String(process.env.FRONTEND_URL || process.env.APP_URL || "http://localhost:5173").replace(/\/+$/, "");
  return sendMail({
    to,
    subject: `Sales Daily Report - ${employeeName || employeeId || "Sales Team"} - ${reportDate}`,
    html: brandTemplate({
      title: "Sales Lead Status Report",
      greeting: managerName || "Manager",
      intro: `${employeeName || employeeId || "Sales employee"} updated sales lead work. The daily report was saved in GoBright Admin.`,
      rows: [
        { label: "Employee", value: `${employeeName || "-"}${employeeId ? ` (${employeeId})` : ""}` },
        { label: "Report Date", value: reportDate },
        { label: "Total Leads", value: summary.total ?? 0 },
        { label: "Assigned", value: summary.assigned ?? 0 },
        { label: "In Progress", value: summary.in_process ?? 0 },
        { label: "Follow-up", value: summary.follow_up ?? 0 },
        { label: "Pending", value: summary.pending ?? 0 },
        { label: "Report", value: summary.report ?? 0 },
        { label: "Completed", value: summary.completed ?? 0 },
        { label: "Last Updated Lead", value: changedLead?.leadName || changedLead?.companyName || "-" },
        { label: "Latest Notes", value: changedLead?.lastFollowUpNote || changedLead?.meetingNotes || content || "-" },
      ],
      cta: "Open reports",
      ctaUrl: `${appUrl}/manager/workspace/reports/create-report`,
    }),
  });
}

async function sendFollowUpReminderEmail({ to, name, managerName, leads = [], scope = "employee" }) {
  const leadRows = leads.slice(0, 10).map((lead, index) => ({
    label: `Lead ${index + 1}`,
    value: `${lead.leadName || lead.companyName || "Lead"} | ${lead.city || "No city"} | ${formatDate(lead.nextMeetingDate)}`,
  }));
  return sendMail({
    to,
    subject: `Today Follow-up Leads Reminder (${leads.length})`,
    html: brandTemplate({
      title: "Today Follow-up Leads",
      eyebrow: "6 AM Reminder",
      greeting: name || "Team Member",
      intro: scope === "employee"
        ? `You have ${leads.length} follow-up lead(s) today. Please review and update the lead after the call or meeting.`
        : `${managerName || "Your team"} has ${leads.length} follow-up lead(s) scheduled today.`,
      rows: leadRows,
      cta: "Open GoBright Admin notifications",
      footer: "This reminder was sent automatically by GoBright Admin.",
    }),
  });
}

async function sendLeaveApprovalEmail(employee, status, managerName) {
  const body = status === "approved"
    ? `Your leave request has been approved by ${managerName || "the manager"}.`
    : `Your leave request has been rejected by ${managerName || "the manager"}.`;
  return sendMail({
    to: employee.email || "",
    subject: status === "approved" ? "Leave Approved" : "Leave Rejected",
    html: brandTemplate({
      title: status === "approved" ? "Leave Approved" : "Leave Rejected",
      greeting: employee.name || "Team Member",
      intro: body,
    }),
  });
}

async function sendPermissionApprovalEmail(employee, status, managerName) {
  const body = status === "approved"
    ? `Your permission request has been approved by ${managerName || "the manager"}.`
    : `Your permission request has been rejected by ${managerName || "the manager"}.`;
  return sendMail({
    to: employee.email || "",
    subject: status === "approved" ? "Permission Approved" : "Permission Rejected",
    html: brandTemplate({
      title: status === "approved" ? "Permission Approved" : "Permission Rejected",
      greeting: employee.name || "Team Member",
      intro: body,
    }),
  });
}

module.exports = {
  sendFollowUpReminderEmail,
  sendLeadAssignedEmail,
  sendLeadStatusUpdateEmail,
  sendSalesDailyReportEmail,
  sendLeaveApprovalEmail,
  sendOtpEmail,
  sendPermissionApprovalEmail,
  sendWorkAssignedEmail,
};
