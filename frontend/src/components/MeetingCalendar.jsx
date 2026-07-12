import { Calendar, dateFnsLocalizer } from 'react-big-calendar';
import format from 'date-fns/format';
import parse from 'date-fns/parse';
import startOfWeek from 'date-fns/startOfWeek';
import getDay from 'date-fns/getDay';
import enUS from 'date-fns/locale/en-US';
import 'react-big-calendar/lib/css/react-big-calendar.css';

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: () => startOfWeek(new Date(), { weekStartsOn: 1 }),
  getDay,
  locales: { 'en-US': enUS }
});

// Colors match the status badges used in the list view, so the two views feel consistent
const STATUS_COLORS = {
  pending: '#e8ecf7',
  accepted: '#1f9d55',
  rejected: '#d9455f',
  cancelled: '#9ca3af'
};

export default function MeetingCalendar({ meetings, onSelectMeeting }) {
  const events = meetings.map((m) => ({
    id: m._id,
    title: `${m.title} (${m.status})`,
    start: new Date(m.startTime),
    end: new Date(m.endTime),
    resource: m
  }));

  const eventPropGetter = (event) => {
    const bg = STATUS_COLORS[event.resource.status] || '#3b6bff';
    const isDark = event.resource.status !== 'pending';
    return {
      style: {
        backgroundColor: bg,
        color: isDark ? '#fff' : '#1c2333',
        borderRadius: '6px',
        border: 'none',
        fontSize: '0.8rem'
      }
    };
  };

  return (
    <div style={{ height: 520 }}>
      <Calendar
        localizer={localizer}
        events={events}
        startAccessor="start"
        endAccessor="end"
        eventPropGetter={eventPropGetter}
        onSelectEvent={(event) => onSelectMeeting?.(event.resource)}
        views={['month', 'week', 'day', 'agenda']}
        defaultView="week"
        popup
      />
    </div>
  );
}
