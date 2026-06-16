const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.MAIL_USER || "gobright.growth@gmail.com",
    pass: process.env.MAIL_PASS || "",
  },
});

async function sendLeaveApprovalEmail(employee, status, managerName) {
  try {
    const subject = status === "approved" ? "Leave Approved ✅" : "Leave Rejected ❌";
    const body = status === "approved"
      ? `Your leave request has been <b>APPROVED</b> by ${managerName || "the manager"}.`
      : `Your leave request has been <b>REJECTED</b> by ${managerName || "the manager"}.`;

    await transporter.sendMail({
      from: process.env.MAIL_USER || "gobright.growth@gmail.com",
      to: employee.email || "",
      subject,
      html: `<p>Dear ${employee.name},</p><p>${body}</p><p>Regards,<br>GB Admin</p>`,
    });
    return true;
  } catch (error) {
    console.error("Email send error:", error.message);
    return false;
  }
}

async function sendPermissionApprovalEmail(employee, status, managerName) {
  try {
    const subject = status === "approved" ? "Permission Approved ✅" : "Permission Rejected ❌";
    const body = status === "approved"
      ? `Your permission request has been <b>APPROVED</b> by ${managerName || "the manager"}.`
      : `Your permission request has been <b>REJECTED</b> by ${managerName || "the manager"}.`;

    await transporter.sendMail({
      from: process.env.MAIL_USER || "gobright.growth@gmail.com",
      to: employee.email || "",
      subject,
      html: `<p>Dear ${employee.name},</p><p>${body}</p><p>Regards,<br>GB Admin</p>`,
    });
    return true;
  } catch (error) {
    console.error("Email send error:", error.message);
    return false;
  }
}

module.exports = {
  sendLeaveApprovalEmail,
  sendPermissionApprovalEmail,
};
