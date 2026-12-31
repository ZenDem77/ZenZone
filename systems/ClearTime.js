const tenths = (seconds) => Math.floor(seconds * 10 + 1e-6);
const minutes = (whole) => `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
const CALENDAR = new Intl.DateTimeFormat('en-US', { year: 'numeric', month: '2-digit', day: '2-digit' });
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export class ClearTime {
  static none = '–:––.–';

  static text(seconds) {
    const all = tenths(seconds);
    return `${minutes(Math.floor(all / 10))}.${all % 10}`;
  }

  static limit(seconds) {
    return minutes(Math.round(seconds));
  }

  static apart(one, other) {
    return (Math.abs(tenths(one) - tenths(other)) / 10).toFixed(1);
  }

  static date(now) {
    const parts = Object.fromEntries(CALENDAR.formatToParts(now).map(({ type, value }) => [type, value]));
    return `${parts.year}-${parts.month}-${parts.day}`;
  }

  static day(date) {
    const [year, month, day] = date.split('-').map(Number);
    return `${day} ${MONTHS[month - 1]} ${year}`;
  }
}
