const dayLength = 86_400_000;
const ufaClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Yekaterinburg',
  year: 'numeric', month: 'numeric', day: 'numeric',
  hour: 'numeric', minute: 'numeric', hourCycle: 'h23',
});
const weekdays = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const nextWeekdays = ['в воскресенье', 'в понедельник', 'во вторник', 'в среду', 'в четверг', 'в пятницу', 'в субботу'];

function ufaNow() {
  const parts = Object.fromEntries(ufaClock.formatToParts().map(({ type, value }) => [type, Number(value)]));
  return new Date(Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute));
}

function dateKey(date) {
  return date.toISOString().slice(0, 10);
}

export function holidayFor(date, holidays = []) {
  const key = dateKey(date);
  return holidays.find(holiday => key >= holiday.start && key <= holiday.end);
}

function seasonOf(date, seasons) {
  const monthAndDay = (date.getUTCMonth() + 1) * 100 + date.getUTCDate();
  return monthAndDay >= seasons.summer.start && monthAndDay < seasons.winter.start ? 'summer' : 'winter';
}

export function openingHours(date, seasons, holidays = []) {
  const holiday = holidayFor(date, holidays);
  if (holiday) return { holiday };

  const weekday = date.getUTCDay();
  const season = seasons[seasonOf(date, seasons)];
  const nextWeek = new Date(date.getTime() + 7 * dayLength);
  if (weekday === season.cleaning_day && nextWeek.getUTCMonth() !== date.getUTCMonth()) return { cleaning: true };
  return { hours: season.shifts.find(shift => shift.days.includes(weekday))?.hours };
}

export function statusAt(now, seasons, holidays = []) {
  const { hours, holiday } = openingHours(now, seasons, holidays);
  const hour = now.getUTCHours();
  if (hours && hour >= hours[0] && hour < hours[1]) return { open: true, text: `Открыто до ${hours[1]}:00` };
  if (hours && hour < hours[0]) return { open: false, text: `Закрыто · откроемся сегодня в ${hours[0]}:00` };

  // The New Year holiday range is longer than one week.
  for (let offset = 1; offset <= 31; offset++) {
    const next = new Date(now.getTime() + offset * dayLength);
    const { hours: nextHours } = openingHours(next, seasons, holidays);
    if (nextHours) {
      const day = offset === 1 ? 'завтра'
        : offset <= 7 ? nextWeekdays[next.getUTCDay()]
        : `в ${next.getUTCDate()}.${next.getUTCMonth() + 1}`;
      const prefix = holiday ? 'Праздничный день' : 'Закрыто';
      return { open: false, holiday, text: `${prefix} · откроемся ${day} в ${nextHours[0]}:00` };
    }
  }
  return { open: false, holiday, text: holiday ? 'Праздничный день' : 'Закрыто' };
}

function weekOf(now) {
  const monday = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (now.getUTCDay() + 6) % 7);
  return Array.from({ length: 7 }, (_, i) => new Date(monday + i * dayLength));
}

function dayCard(date, today, seasons, holidays) {
  const { hours, cleaning, holiday } = openingHours(date, seasons, holidays);
  const card = document.createElement('div');
  card.className = 'sticker week-day';
  card.toggleAttribute('data-open', Boolean(hours));
  if (today) card.setAttribute('aria-current', 'date');

  const weekday = document.createElement('span');
  const number = document.createElement('b');
  const schedule = document.createElement('span');
  weekday.textContent = weekdays[date.getUTCDay()];
  number.textContent = date.getUTCDate();
  if (holiday) {
    schedule.textContent = '🎉 праздник.';
    schedule.setAttribute('aria-label', `Праздничный день: ${holiday.label}`);
    card.setAttribute('title', holiday.label);
  } else {
    schedule.textContent = hours ? hours.join('–') : cleaning ? '🧽 санитар.' : '😴 вых.';
    if (!hours) schedule.setAttribute('aria-label', cleaning ? 'Санитарный день' : 'Выходной');
  }
  card.append(weekday, number, schedule);
  return card;
}

export function mountHours(root) {
  const seasons = JSON.parse(root.dataset.hours);
  const holidays = JSON.parse(root.dataset.holidays || '[]');
  const badges = [...document.querySelectorAll('[data-live-status]')];
  const week = root.querySelector('[data-week]');
  const heading = root.querySelector('[data-hours-heading]');
  const open = root.querySelector('[data-when-open]');
  const closed = root.querySelector('[data-when-closed]');
  const buttons = [...root.querySelectorAll('[data-season]')];
  const schedules = [...root.querySelectorAll('[data-schedule]')];
  let selectedSeason;
  let day;

  function showSeason(season) {
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.season === season));
    for (const schedule of schedules) schedule.hidden = schedule.dataset.schedule !== season;
  }

  for (const button of buttons) {
    button.addEventListener('click', () => {
      selectedSeason = button.dataset.season;
      showSeason(selectedSeason);
    });
  }
  root.querySelector('[data-season-controls]').hidden = false;

  function update() {
    const now = ufaNow();
    const status = statusAt(now, seasons, holidays);
    for (const badge of badges) {
      badge.toggleAttribute('data-open', status.open);
      badge.querySelector('[data-status-text]').textContent = status.text;
    }
    heading.textContent = status.open ? 'Мы открыты!' : status.holiday ? 'Праздничный день' : 'Мы отдыхаем…';
    open.hidden = !status.open;
    closed.hidden = status.open;

    const newDay = now.toISOString().slice(0, 10);
    if (newDay !== day) {
      day = newDay;
      week.replaceChildren(...weekOf(now).map(date => dayCard(date, date.toISOString().startsWith(day), seasons, holidays)));
      week.hidden = false;
      showSeason(selectedSeason ?? seasonOf(now, seasons));
    }
  }

  update();
  setInterval(update, 15_000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
}
