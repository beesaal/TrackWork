// src/shared/utils/dateUtils.js
import { format, startOfWeek, endOfWeek, eachDayOfInterval, addWeeks, subWeeks, parseISO, isAfter, isBefore, isToday } from 'date-fns';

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

export const isDateInRange = (date, startDate, endDate) => {
  const d = new Date(date);
  const start = startDate ? new Date(startDate) : null;
  const end = endDate ? new Date(endDate) : null;
  
  if (start && d < start) return false;
  if (end && d > end) return false;
  return true;
};

export const formatDateRange = (startDate, endDate, formatStr = 'MMM d') => {
  if (!startDate && !endDate) return '';
  if (startDate === endDate) return format(new Date(startDate), formatStr);
  return `${format(new Date(startDate), formatStr)} - ${format(new Date(endDate), formatStr)}`;
};