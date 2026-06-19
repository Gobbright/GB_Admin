/**
 * GoBright Email Template System
 * Centralized, colorful HTML email templates with detailed information
 * Used for work assignments, leave requests, lead assignments, and more
 */

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatDate(value) {
  if (!value) return 'Not set';
  return new Date(value).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatTime(value) {
  if (!value) return 'Not set';
  return new Date(value).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Base Email Template with Header and Footer
 */
function baseTemplate({ title, eyebrow = 'GoBright Admin', greeting, content, footer = 'Regards, GoBright Admin' }) {
  return `
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin:0;background:#f4f7fb;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f7fb;padding:24px 12px;">
          <tr>
            <td align="center">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;overflow:hidden;border-radius:12px;background:#ffffff;box-shadow:0 8px 24px rgba(15,23,42,0.12);">
                <!-- Header Section -->
                <tr>
                  <td style="background:linear-gradient(135deg,#e32028 0%,#ff7a18 48%,#2563eb 100%);padding:32px 24px;color:#ffffff;">
                    <p style="margin:0 0 8px;font-size:11px;font-weight:900;letter-spacing:.2em;text-transform:uppercase;">${escapeHtml(eyebrow)}</p>
                    <h1 style="margin:0;font-size:28px;line-height:1.2;font-weight:900;">${escapeHtml(title)}</h1>
                  </td>
                </tr>
                <!-- Content Section -->
                <tr>
                  <td style="padding:32px 24px;">
                    ${greeting ? `<p style="margin:0 0 16px;font-size:16px;font-weight:800;">Dear ${escapeHtml(greeting)},</p>` : ''}
                    ${content}
                    <p style="margin:24px 0 0;color:#64748b;font-size:12px;line-height:1.6;">${escapeHtml(footer)}</p>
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

/**
 * Detail Row HTML
 */
function detailRow(label, value) {
  return `
    <tr>
      <td style="padding:12px;border-bottom:1px solid #f1f5f9;color:#64748b;font-size:13px;font-weight:700;">${escapeHtml(label)}</td>
      <td style="padding:12px;border-bottom:1px solid #f1f5f9;color:#0f172a;font-size:13px;font-weight:600;">${escapeHtml(value || '-')}</td>
    </tr>
  `;
}

/**
 * Status Badge HTML
 */
function statusBadge(status, statusText) {
  const statusColorMap = {
    pending: '#eab308',
    in_progress: '#2563eb',
    in_process: '#2563eb',
    completed: '#16a34a',
    assigned: '#9333ea',
    follow_up: '#ff7a18',
    converted: '#16a34a',
    lost: '#ef4444',
    approved: '#16a34a',
    rejected: '#dc2626',
    meeting_scheduled: '#2563eb',
    followup_pending: '#eab308',
    proposal_sent: '#2563eb',
    negotiation: '#ff7a18',
  };

  const color = statusColorMap[status] || '#6b7280';
  return `
    <span style="display:inline-block;padding:6px 12px;border-radius:9999px;background-color:${color};color:#ffffff;font-size:12px;font-weight:700;">${escapeHtml(statusText)}</span>
  `;
}

/**
 * Action Button HTML
 */
function actionButton(text, url) {
  return `
    <a href="${escapeHtml(url)}" style="display:inline-block;border-radius:8px;background:#e32028;color:#ffffff;padding:12px 24px;font-size:14px;font-weight:700;text-decoration:none;margin:4px;">
      ${escapeHtml(text)}
    </a>
  `;
}

/**
 * Work Assignment Email - Employee receiving new work
 */
function workAssignmentEmail({ work, assigneeName, assignerName, appUrl }) {
  const isCompleted = String(work.title || '').toLowerCase().startsWith('completed:');
  const workUrl = isCompleted
    ? `${appUrl}/manager/workspace/work/completed-work`
    : work.assignmentType === 'target'
      ? `${appUrl}/employee/workspace/work/target`
      : `${appUrl}/employee/workspace/work/my-all-work`;

  const detailsTable = `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;background:#ffffff;margin:16px 0;">
      ${detailRow('Title', work.title)}
      ${detailRow('Client', work.clientName || '-')}
      ${detailRow('Assigned By', work.assignedByName || assignerName || work.assignedBy || '-')}
      ${detailRow('Assigned To', work.assignedToName || assigneeName || work.assignedTo || '-')}
      ${detailRow('Priority', work.priority || 'Medium')}
      ${detailRow('Due Date', formatDate(work.dueDate))}
      ${detailRow('Description', work.description || work.targetDetails || '-')}
    </table>
  `;

  const content = `
    <p style="margin:0 0 18px;color:#475569;font-size:14px;line-height:1.6;">
      ${escapeHtml(
        isCompleted
          ? `${assignerName || 'Team member'} completed assigned work and submitted notes.`
          : `${assignerName || 'Manager'} assigned a new ${work.assignmentType === 'target' ? 'target' : 'work item'} to you.`
      )}
    </p>
    ${detailsTable}
    <div style="margin:20px 0;text-align:center;">
      ${actionButton(isCompleted ? 'View Completed Work' : 'View Assigned Work', workUrl)}
    </div>
  `;

  return baseTemplate({
    title: isCompleted ? 'Assigned Work Completed' : `New ${work.assignmentType === 'target' ? 'Target' : 'Work'} Assigned`,
    greeting: assigneeName || work.assignedTo || 'Team Member',
    content,
  });
}

/**
 * Lead Assignment Email - Sales employee receiving new lead
 */
function leadAssignmentEmail({ lead, assigneeName, assignerName, appUrl }) {
  const detailsTable = `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;background:#ffffff;margin:16px 0;">
      ${detailRow('Lead Name', lead.leadName || lead.companyName || '-')}
      ${detailRow('Company', lead.companyName || '-')}
      ${detailRow('Contact Person', lead.contactPerson || '-')}
      ${detailRow('Phone', lead.phone || lead.clientNumber || '-')}
      ${detailRow('Email', lead.email || '-')}
      ${detailRow('City / Area', [lead.city, lead.areaLocality].filter(Boolean).join(' / ') || '-')}
      ${detailRow('Address', lead.address || lead.fullAddress || '-')}
      ${detailRow('Next Meeting', formatDate(lead.nextMeetingDate))}
      ${detailRow('Requirements', lead.requirementDetails || lead.meetingNotes || '-')}
      ${detailRow('Estimated Budget', lead.estimatedBudget ? `₹${lead.estimatedBudget}` : '-')}
    </table>
  `;

  const content = `
    <p style="margin:0 0 18px;color:#475569;font-size:14px;line-height:1.6;">
      ${escapeHtml(`${assignerName || 'Sales Manager'} assigned a new sales lead to you. Please review the details and schedule a follow-up call or meeting.`)}
    </p>
    ${detailsTable}
    <div style="margin:20px 0;text-align:center;">
      ${actionButton('View Lead Details', `${appUrl}/employee/workspace/my-leads`)}
      ${actionButton('Schedule Meeting', `${appUrl}/employee/workspace/my-leads/${lead._id}`)}
    </div>
  `;

  return baseTemplate({
    title: 'New Sales Lead Assigned',
    greeting: assigneeName || lead.assignedToName || 'Sales Team',
    content,
  });
}

/**
 * Lead Status Update Email - Super Admin getting notified of lead changes
 */
function leadStatusUpdateEmail({ lead, actorName, superAdminName, appUrl }) {
  const detailsTable = `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;background:#ffffff;margin:16px 0;">
      ${detailRow('Lead Name', lead.leadName || lead.companyName || '-')}
      ${detailRow('Assigned To', lead.assignedToName || lead.assignedTo || '-')}
      ${detailRow('Lead Status', lead.status || '-')}
      ${detailRow('Work Status', lead.workStatus || '-')}
      ${detailRow('Follow-up Stage', lead.followUpStage || '0')}
      ${detailRow('Next Meeting', formatDate(lead.nextMeetingDate))}
      ${detailRow('Latest Notes', lead.lastFollowUpNote || lead.meetingNotes || '-')}
      ${detailRow('Updated By', actorName || lead.assignedToName || '-')}
      ${detailRow('Updated At', formatDate(new Date()))}
    </table>
  `;

  const content = `
    <p style="margin:0 0 18px;color:#475569;font-size:14px;line-height:1.6;">
      ${escapeHtml(`${actorName || 'Sales team'} updated an assigned lead. Review the changes and take any necessary action.`)}
    </p>
    ${detailsTable}
    <div style="margin:20px 0;text-align:center;">
      ${actionButton('View Lead Details', `${appUrl}/super-admin/workspace/my-leads/all-leads/${lead._id}`)}
      ${actionButton('All Leads', `${appUrl}/super-admin/workspace/my-leads/all-leads`)}
    </div>
  `;

  return baseTemplate({
    title: 'Sales Lead Updated',
    greeting: superAdminName || 'Super Admin',
    content,
  });
}

/**
 * Work Completion Email - Manager receiving completed work notification
 */
function workCompletionEmail({ work, employeeName, managerName, appUrl }) {
  const detailsTable = `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;background:#ffffff;margin:16px 0;">
      ${detailRow('Work Title', work.title)}
      ${detailRow('Assigned To', work.assignedToName || employeeName || '-')}
      ${detailRow('Completed By', employeeName || '-')}
      ${detailRow('Status', 'Completed')}
      ${detailRow('Completion Date', formatDate(new Date()))}
      ${detailRow('Submitted Notes', work.submissionNotes || work.description || '-')}
    </table>
  `;

  const content = `
    <p style="margin:0 0 18px;color:#475569;font-size:14px;line-height:1.6;">
      ${escapeHtml(`${employeeName || 'Team member'} completed assigned work and submitted notes for your review.`)}
    </p>
    ${detailsTable}
    <div style="margin:20px 0;text-align:center;">
      ${actionButton('Review Completion', `${appUrl}/manager/workspace/work/completed-work`)}
      ${actionButton('Approve', `${appUrl}/manager/workspace/work/completed-work/${work._id}`)}
    </div>
  `;

  return baseTemplate({
    title: 'Work Completed',
    greeting: managerName || 'Manager',
    content,
  });
}

/**
 * Leave Request Email - Manager receiving leave request
 */
function leaveRequestEmail({ employee, leaveType, fromDate, toDate, reason, managerName, appUrl, diffDays }) {
  const detailsTable = `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;background:#ffffff;margin:16px 0;">
      ${detailRow('Employee Name', employee.name || '-')}
      ${detailRow('Employee ID', employee.employeeId || '-')}
      ${detailRow('Leave Type', leaveType || '-')}
      ${detailRow('From Date', formatDate(fromDate))}
      ${detailRow('To Date', formatDate(toDate))}
      ${detailRow('Number of Days', String(diffDays))}
      ${detailRow('Reason', reason || '-')}
    </table>
  `;

  const content = `
    <p style="margin:0 0 18px;color:#475569;font-size:14px;line-height:1.6;">
      ${escapeHtml(`${employee.name || 'An employee'} has submitted a ${leaveType} leave request for your review and approval.`)}
    </p>
    ${detailsTable}
    <div style="margin:20px 0;text-align:center;">
      ${actionButton('Review Request', `${appUrl}/manager/workspace/leave/leave-requests`)}
      ${actionButton('Approve', `${appUrl}/manager/workspace/leave/leave-requests/${employee.employeeId}`)}
    </div>
  `;

  return baseTemplate({
    title: 'New Leave Request',
    greeting: managerName || 'Manager',
    content,
  });
}

/**
 * Leave Approval Email - Employee receiving approval confirmation
 */
function leaveApprovalEmail({ employee, leaveType, fromDate, toDate, status, approverName, appUrl, diffDays }) {
  const isApproved = status === 'approved';
  const detailsTable = `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;background:#ffffff;margin:16px 0;">
      ${detailRow('Leave Type', leaveType || '-')}
      ${detailRow('From Date', formatDate(fromDate))}
      ${detailRow('To Date', formatDate(toDate))}
      ${detailRow('Number of Days', String(diffDays))}
      ${detailRow('Status', isApproved ? '✓ Approved' : '✗ Rejected')}
      ${detailRow('Approved By', approverName || '-')}
    </table>
  `;

  const content = `
    <p style="margin:0 0 18px;color:#475569;font-size:14px;line-height:1.6;">
      ${escapeHtml(
        isApproved
          ? `Your ${leaveType} leave request has been approved by ${approverName || 'the manager'}.`
          : `Your ${leaveType} leave request has been rejected by ${approverName || 'the manager'}.`
      )}
    </p>
    ${detailsTable}
    <div style="margin:20px 0;text-align:center;">
      ${actionButton('View Leave Status', `${appUrl}/employee/workspace/leave/my-requests`)}
    </div>
  `;

  return baseTemplate({
    title: isApproved ? '✓ Leave Approved' : '✗ Leave Rejected',
    greeting: employee.name || 'Team Member',
    content,
  });
}

/**
 * Lead Follow-up Reminder Email - 6 AM daily reminder
 */
function leadFollowUpReminderEmail({ recipientName, leads, recipientRole, appUrl, reportDate }) {
  const leadsList = leads.slice(0, 15).map((lead, index) => `
    <tr>
      <td style="padding:10px 12px;border-bottom:1px solid #f1f5f9;color:#0f172a;font-size:13px;font-weight:600;">${index + 1}</td>
      <td style="padding:10px 12px;border-bottom:1px solid #f1f5f9;color:#0f172a;font-size:13px;font-weight:600;">${escapeHtml(lead.leadName || lead.companyName || 'Lead')}</td>
      <td style="padding:10px 12px;border-bottom:1px solid #f1f5f9;color:#64748b;font-size:13px;">${escapeHtml(lead.phone || '-')}</td>
      <td style="padding:10px 12px;border-bottom:1px solid #f1f5f9;color:#64748b;font-size:13px;">${escapeHtml(lead.city || '-')}</td>
    </tr>
  `).join('');

  const leadsTable = `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;background:#ffffff;margin:16px 0;">
      <tr style="background:#f9fafb;">
        <th style="padding:10px 12px;text-align:left;color:#64748b;font-size:12px;font-weight:700;">No.</th>
        <th style="padding:10px 12px;text-align:left;color:#64748b;font-size:12px;font-weight:700;">Lead Name</th>
        <th style="padding:10px 12px;text-align:left;color:#64748b;font-size:12px;font-weight:700;">Phone</th>
        <th style="padding:10px 12px;text-align:left;color:#64748b;font-size:12px;font-weight:700;">City</th>
      </tr>
      ${leadsList}
    </table>
  `;

  const content = `
    <p style="margin:0 0 12px;color:#475569;font-size:14px;line-height:1.6;">
      <strong>${escapeHtml(recipientRole === 'manager' ? `Your team has ${leads.length} follow-up lead(s) scheduled for today. Please ensure your team members complete the follow-ups.` : `You have ${leads.length} follow-up lead(s) scheduled for today. Please review and update each lead after your call or meeting.`)}</strong>
    </p>
    <p style="margin:0 0 18px;color:#64748b;font-size:13px;">Report Date: ${formatDate(reportDate)}</p>
    ${leadsTable}
    <div style="margin:20px 0;text-align:center;">
      ${actionButton('View Follow-ups', `${appUrl}/${recipientRole === 'manager' ? 'manager' : 'employee'}/workspace/work/follow-up`)}
    </div>
    <p style="margin:16px 0 0;color:#64748b;font-size:12px;">This is an automated reminder sent by GoBright Admin. Please take action within business hours.</p>
  `;

  return baseTemplate({
    title: 'Daily Lead Follow-up Reminder',
    eyebrow: '6 AM Reminder',
    greeting: recipientName || 'Team Member',
    content,
  });
}

/**
 * Sales Manager Daily Report Email - 6 PM report of leads due for follow-up
 */
function salesManagerDailyReportEmail({ managerName, employeeLeads, appUrl, reportDate }) {
  // Group leads by employee
  const employeeGroups = Array.from(
    employeeLeads.reduce((map, lead) => {
      const empId = lead.assignedTo;
      if (!map.has(empId)) map.set(empId, []);
      map.get(empId).push(lead);
      return map;
    }, new Map()).entries()
  );

  const employeeLeadRows = employeeGroups.map(([empId, leads]) => {
    const leadsList = leads.map((lead) => `
      <div style="margin:4px 0;padding:6px 0;border-bottom:1px solid #e2e8f0;">
        <strong>${escapeHtml(lead.leadName || lead.companyName || 'Lead')}</strong> - ${escapeHtml(lead.phone || '-')} - ${formatDate(lead.nextMeetingDate)}
      </div>
    `).join('');

    const assignedToName = leads[0]?.assignedToName || empId || 'Unknown Employee';

    return `
      <div style="margin:16px 0;padding:12px;background:#f9fafb;border-radius:6px;border-left:4px solid #e32028;">
        <p style="margin:0 0 8px;font-weight:700;color:#0f172a;font-size:14px;">${escapeHtml(assignedToName)}</p>
        <p style="margin:0;color:#64748b;font-size:12px;font-weight:600;">${leads.length} lead(s) due for follow-up</p>
        <div style="margin:8px 0 0;">
          ${leadsList}
        </div>
      </div>
    `;
  }).join('');

  const content = `
    <p style="margin:0 0 18px;color:#475569;font-size:14px;line-height:1.6;">
      <strong>Daily sales lead follow-up status report</strong> for ${formatDate(reportDate)}. Below are all leads assigned to your team that have follow-up meetings scheduled for today.
    </p>
    <p style="margin:0 0 18px;color:#64748b;font-size:13px;">
      <strong>Total Leads Due Today:</strong> ${employeeLeads.length}
    </p>
    ${employeeLeadRows}
    <div style="margin:24px 0;padding:12px;background:#e32028;border-radius:6px;color:#ffffff;">
      <p style="margin:0;font-size:14px;font-weight:700;">Action Required</p>
      <p style="margin:8px 0 0;font-size:13px;">Please ensure all team members follow up with their assigned leads. Update lead status in GoBright Admin after each interaction.</p>
    </div>
    <div style="margin:20px 0;text-align:center;">
      ${actionButton('View All Leads', `${appUrl}/manager/workspace/my-leads/assigned-leads`)}
      ${actionButton('Team Report', `${appUrl}/manager/workspace/reports/team-report`)}
    </div>
  `;

  return baseTemplate({
    title: 'Daily Lead Follow-up Report',
    eyebrow: '6 PM Report',
    greeting: managerName || 'Sales Manager',
    content,
    footer: 'This is an automated daily report from GoBright Admin. Sent at 6:00 PM IST.',
  });
}

module.exports = {
  baseTemplate,
  detailRow,
  statusBadge,
  actionButton,
  workAssignmentEmail,
  leadAssignmentEmail,
  leadStatusUpdateEmail,
  workCompletionEmail,
  leaveRequestEmail,
  leaveApprovalEmail,
  leadFollowUpReminderEmail,
  salesManagerDailyReportEmail,
  escapeHtml,
  formatDate,
  formatTime,
};
