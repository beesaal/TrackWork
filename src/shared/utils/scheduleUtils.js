// src/utils/scheduleUtils.js
import { format, startOfWeek, endOfWeek, eachDayOfInterval, addWeeks, subWeeks, parseISO } from 'date-fns';

export const getWeekRange = (date = new Date()) => {
  const start = startOfWeek(date, { weekStartsOn: 1 });
  const end = endOfWeek(date, { weekStartsOn: 1 });
  return { start, end };
};

export const getWeekDays = (date = new Date()) => {
  const { start, end } = getWeekRange(date);
  return eachDayOfInterval({ start, end });
};

export const formatTimeForDisplay = (time) => {
  if (!time) return '';
  return time;
};

export const formatDateForDisplay = (date) => {
  if (!date) return '';
  return format(parseISO(date), 'EEE, MMM d');
};

export const calculateShiftDuration = (startTime, endTime) => {
  const [startHour, startMin] = startTime.split(':').map(Number);
  const [endHour, endMin] = endTime.split(':').map(Number);
  const startTotal = startHour * 60 + startMin;
  const endTotal = endHour * 60 + endMin;
  const diffMinutes = endTotal - startTotal;
  const hours = Math.floor(diffMinutes / 60);
  const minutes = diffMinutes % 60;
  return hours > 0 ? `${hours}h ${minutes > 0 ? `${minutes}m` : ''}` : `${minutes}m`;
};

export const POSITIONS = [
  'Cashier',
  'Stock Clerk',
  'Sales Associate',
  'Customer Service',
  'Manager',
  'Supervisor',
  'Warehouse',
  'Delivery',
  'Cleaner',
  'Security'
];

export const LOCATIONS = [
  'Main Store',
  'Warehouse',
  'Downtown Location',
  'Shopping Mall',
  'Airport Branch',
  'Online Fulfillment'
];

export const SHIFT_STATUS = {
  SCHEDULED: 'scheduled',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled'
};

export const SWAP_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected'
};