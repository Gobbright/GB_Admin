/**
 * Lead Status Helper
 * Utility functions for managing lead statuses and follow-ups
 */

import { colors, getStatusColor } from '../styles/designSystem';

export const LEAD_STATUSES = {
  meeting_scheduled: 'Meeting Scheduled',
  followup_pending: 'Follow-up Pending',
  proposal_sent: 'Proposal Sent',
  negotiation: 'In Negotiation',
  converted: 'Converted',
  lost: 'Lost',
};

export const LEAD_WORK_STATUSES = {
  ready: 'Ready',
  assigned: 'Assigned',
  in_process: 'In Progress',
  follow_up: 'Follow-up Due',
  pending: 'Pending',
  report: 'Report Pending',
  completed: 'Completed',
};

export const FOLLOW_UP_STATUSES = {
  pending: 'Pending',
  completed: 'Completed',
  rescheduled: 'Rescheduled',
};

/**
 * Get readable status label
 */
export function getLeadStatusLabel(status, statusType = 'status') {
  if (statusType === 'workStatus') {
    return LEAD_WORK_STATUSES[status] || status;
  } else if (statusType === 'followUpStatus') {
    return FOLLOW_UP_STATUSES[status] || status;
  }
  return LEAD_STATUSES[status] || status;
}

/**
 * Get color for lead status
 */
export function getLeadStatusColorInfo(status, statusType = 'status') {
  const color = getStatusColor(status);
  return {
    color,
    backgroundColor: `rgba(${hexToRgb(color)}, 0.1)`,
    label: getLeadStatusLabel(status, statusType),
  };
}

/**
 * Convert hex color to RGB
 */
function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return '0, 0, 0';
  return [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)].join(', ');
}

/**
 * Check if lead needs follow-up
 */
export function needsFollowUp(lead) {
  const nextMeetingDate = lead?.nextMeetingDate ? new Date(lead.nextMeetingDate) : null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (!nextMeetingDate) return false;

  const nextDate = new Date(nextMeetingDate);
  nextDate.setHours(0, 0, 0, 0);

  return nextDate <= today && lead?.workStatus === 'follow_up';
}

/**
 * Format follow-up date for display
 */
export function formatFollowUpDate(date) {
  if (!date) return 'Not set';

  const d = new Date(date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const nextDate = new Date(d);
  nextDate.setHours(0, 0, 0, 0);

  if (nextDate.getTime() === today.getTime()) {
    return 'Today';
  }

  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (nextDate.getTime() === tomorrow.getTime()) {
    return 'Tomorrow';
  }

  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Check if follow-up is overdue
 */
export function isFollowUpOverdue(lead) {
  const nextMeetingDate = lead?.nextMeetingDate ? new Date(lead.nextMeetingDate) : null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  if (!nextMeetingDate) return false;

  const nextDate = new Date(nextMeetingDate);
  nextDate.setHours(0, 0, 0, 0);

  return nextDate < today && (lead?.workStatus === 'follow_up' || lead?.followUpStatus === 'pending');
}

/**
 * Get lead priority indicator
 */
export function getLeadPriority(lead) {
  if (isFollowUpOverdue(lead)) return 'high';
  if (needsFollowUp(lead)) return 'medium';
  return 'low';
}

/**
 * Days until follow-up
 */
export function daysUntilFollowUp(lead) {
  const nextMeetingDate = lead?.nextMeetingDate ? new Date(lead.nextMeetingDate) : null;
  if (!nextMeetingDate) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const nextDate = new Date(nextMeetingDate);
  nextDate.setHours(0, 0, 0, 0);

  const diffTime = nextDate - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  return diffDays;
}

/**
 * Get all leads grouped by status
 */
export function groupLeadsByStatus(leads, groupBy = 'workStatus') {
  return leads.reduce((grouped, lead) => {
    const key = lead[groupBy] || 'unknown';
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(lead);
    return grouped;
  }, {});
}

/**
 * Sort leads by follow-up urgency
 */
export function sortLeadsByUrgency(leads) {
  return [...leads].sort((a, b) => {
    const aOverdue = isFollowUpOverdue(a);
    const bOverdue = isFollowUpOverdue(b);

    if (aOverdue && !bOverdue) return -1;
    if (!aOverdue && bOverdue) return 1;

    const aDays = daysUntilFollowUp(a) ?? Infinity;
    const bDays = daysUntilFollowUp(b) ?? Infinity;

    return aDays - bDays;
  });
}

/**
 * Lead summary statistics
 */
export function getLeadsSummary(leads) {
  return {
    total: leads.length,
    byStatus: Object.entries(groupLeadsByStatus(leads, 'status')).reduce(
      (acc, [status, items]) => ({ ...acc, [status]: items.length }),
      {}
    ),
    byWorkStatus: Object.entries(groupLeadsByStatus(leads, 'workStatus')).reduce(
      (acc, [status, items]) => ({ ...acc, [status]: items.length }),
      {}
    ),
    needingFollowUp: leads.filter(needsFollowUp).length,
    overdue: leads.filter(isFollowUpOverdue).length,
  };
}
