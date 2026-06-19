const nodemailer = require("nodemailer");
const emailTemplates = require("../templates/emailTemplates");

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
  const appUrl = String(process.env.FRONTEND_URL || process.env.APP_URL || "http://localhost:5173").replace(/\/+$/, "");
  const completed = String(work.title || "").toLowerCase().startsWith("completed:");

  const html = emailTemplates.workAssignmentEmail({
    work,
    assigneeName: assigneeName || work.assignedToName || work.assignedTo || "Team Member",
    assignerName: assignerName || work.assignedByName || work.assignedBy || "Manager",
    appUrl,
  });

  return sendMail({
    to,
    subject: completed
      ? `Work Completed - ${String(work.title).replace(/^Completed:\s*/i, "")}`
      : `New ${work.assignmentType === "target" ? "Target" : "Work"} Assigned - ${work.title}`,
    html,
  });
}

async function sendLeadAssignedEmail({ to, assigneeName, assignerName, lead }) {
  const appUrl = String(process.env.FRONTEND_URL || process.env.APP_URL || "http://localhost:5173").replace(/\/+$/, "");

  const html = emailTemplates.leadAssignmentEmail({
    lead,
    assigneeName: assigneeName || lead.assignedToName || "Sales Team",
    assignerName: assignerName || lead.assignedBy || "Sales Manager",
    appUrl,
  });

  return sendMail({
    to,
    subject: `New Lead Assigned - ${lead.leadName || lead.companyName || "Lead"}`,
    html,
  });
}

async function sendLeadStatusUpdateEmail({ to, superAdminName, actorName, lead }) {
  const appUrl = String(process.env.FRONTEND_URL || process.env.APP_URL || "http://localhost:5173").replace(/\/+$/, "");

  const html = emailTemplates.leadStatusUpdateEmail({
    lead,
    actorName: actorName || lead.assignedToName || "Sales team",
    superAdminName: superAdminName || "Super Admin",
    appUrl,
  });

  return sendMail({
    to,
    subject: `Lead Updated - ${lead.leadName || lead.companyName || "Lead"}`,
    html,
  });
}

async function sendSalesDailyReportEmail({ to, managerName, employeeLeads, reportDate }) {
  const appUrl = String(process.env.FRONTEND_URL || process.env.APP_URL || "http://localhost:5173").replace(/\/+$/, "");

  const html = emailTemplates.salesManagerDailyReportEmail({
    managerName: managerName || "Sales Manager",
    employeeLeads: employeeLeads || [],
    appUrl,
    reportDate: reportDate || new Date(),
  });

  return sendMail({
    to,
    subject: `Sales Daily Report - ${new Date(reportDate || new Date()).toLocaleDateString("en-IN")}`,
    html,
  });
}

async function sendFollowUpReminderEmail({ to, name, managerName, leads = [], scope = "employee" }) {
  const appUrl = String(process.env.FRONTEND_URL || process.env.APP_URL || "http://localhost:5173").replace(/\/+$/, "");

  const html = emailTemplates.leadFollowUpReminderEmail({
    recipientName: name || "Team Member",
    leads: leads || [],
    recipientRole: scope === "employee" ? "employee" : "manager",
    appUrl,
    reportDate: new Date(),
  });

  return sendMail({
    to,
    subject: `Today Follow-up Leads Reminder (${leads.length})`,
    html,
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

async function sendLeaveRequestEmail({
  employeeEmail,
  employeeName,
  managerEmail,
  managerName,
  superAdminEmail,
  fromDate,
  toDate,
  leaveType,
  reason,
  recipientRole,
  employee = {},
}) {
  const appUrl = String(process.env.FRONTEND_URL || process.env.APP_URL || "http://localhost:5173").replace(/\/+$/, "");

  // Calculate number of days
  const from = new Date(fromDate);
  const to = new Date(toDate);
  const diffTime = Math.abs(to - from);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

  if (recipientRole === "manager") {
    // Email to manager when employee submits leave
    const html = emailTemplates.leaveRequestEmail({
      employee: employee || { name: employeeName, employeeId: "" },
      leaveType: leaveType || "-",
      fromDate,
      toDate,
      reason: reason || "-",
      managerName: managerName || "Manager",
      appUrl,
      diffDays,
    });

    return sendMail({
      to: managerEmail,
      subject: `Leave Request from ${employeeName}`,
      html,
    });
  } else if (recipientRole === "superadmin") {
    // Email to super admin for approval chain
    const html = emailTemplates.leaveApprovalEmail({
      employee: employee || { name: employeeName },
      leaveType: leaveType || "-",
      fromDate,
      toDate,
      status: "pending",
      approverName: managerName || "Manager",
      appUrl,
      diffDays,
    });

    return sendMail({
      to: superAdminEmail,
      subject: `Leave Approval - ${employeeName}`,
      html,
    });
  } else if (recipientRole === "employee") {
    // Confirmation email to employee after final approval
    const html = emailTemplates.leaveApprovalEmail({
      employee: employee || { name: employeeName },
      leaveType: leaveType || "-",
      fromDate,
      toDate,
      status: "approved",
      approverName: managerName || "Manager",
      appUrl,
      diffDays,
    });

    return sendMail({
      to: employeeEmail,
      subject: `Leave Request Approved - ${leaveType}`,
      html,
    });
  }

  return false;
}

module.exports = {
  sendFollowUpReminderEmail,
  sendLeadAssignedEmail,
  sendLeadStatusUpdateEmail,
  sendSalesDailyReportEmail,
  sendLeaveApprovalEmail,
  sendLeaveRequestEmail,
  sendOtpEmail,
  sendPermissionApprovalEmail,
  sendWorkAssignedEmail,
};
