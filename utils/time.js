const DAYS = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];

const timeStringToMinutes = (time) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

const nowMinutes = () => {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
};

// Formats a Date using its local calendar fields — never toISOString(), which converts to UTC
// and silently shifts the date backward in any timezone ahead of UTC (e.g. IST, +5:30).
const formatLocalDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const todayDateString = () => formatLocalDate(new Date());

const dateStringToDayOfWeek = (dateString) => {
  const date = new Date(`${dateString}T00:00:00`);
  return DAYS[date.getDay()];
};

module.exports = {
  timeStringToMinutes,
  nowMinutes,
  todayDateString,
  dateStringToDayOfWeek,
  formatLocalDate,
};
