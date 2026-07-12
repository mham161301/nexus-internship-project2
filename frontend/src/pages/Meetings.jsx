import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import MeetingCalendar from '../components/MeetingCalendar';

export default function Meetings() {
  const { user } = useAuth();
  const [meetings, setMeetings] = useState([]);
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ title: '', participantId: '', startTime: '', endTime: '', notes: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState('list'); // 'list' | 'calendar'
  const [selectedMeeting, setSelectedMeeting] = useState(null);

  const loadMeetings = () => api.get('/meetings').then((res) => setMeetings(res.data));

  useEffect(() => {
    loadMeetings();
    // Investors book entrepreneurs and vice versa
    const oppositeRole = user.role === 'investor' ? 'entrepreneur' : 'investor';
    api.get(`/users?role=${oppositeRole}`).then((res) => setUsers(res.data));
  }, [user.role]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api.post('/meetings', form);
      setForm({ title: '', participantId: '', startTime: '', endTime: '', notes: '' });
      loadMeetings();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not schedule meeting');
    } finally {
      setLoading(false);
    }
  };

  const respond = async (id, action) => {
    try {
      await api.patch(`/meetings/${id}/respond`, { action });
      loadMeetings();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update meeting');
    }
  };

  const cancel = async (id) => {
    await api.delete(`/meetings/${id}`);
    loadMeetings();
  };

  return (
    <div className="page">
      <h1>Meetings</h1>

      <div className="card">
        <h2>Schedule a new meeting</h2>
        {error && <div className="error-banner">{error}</div>}
        <form onSubmit={handleCreate} className="grid-form">
          <label>Title
            <input name="title" value={form.title} onChange={handleChange} required />
          </label>
          <label>With
            <select name="participantId" value={form.participantId} onChange={handleChange} required>
              <option value="">Select a {user.role === 'investor' ? 'entrepreneur' : 'investor'}</option>
              {users.map((u) => (
                <option key={u._id} value={u._id}>{u.name}</option>
              ))}
            </select>
          </label>
          <label>Start
            <input type="datetime-local" name="startTime" value={form.startTime} onChange={handleChange} required />
          </label>
          <label>End
            <input type="datetime-local" name="endTime" value={form.endTime} onChange={handleChange} required />
          </label>
          <label className="span-2">Notes
            <input name="notes" value={form.notes} onChange={handleChange} />
          </label>
          <button type="submit" disabled={loading} className="span-2">
            {loading ? 'Scheduling…' : 'Schedule meeting'}
          </button>
        </form>
      </div>

      <div className="card">
        <div className="section-header">
          <h2>Your meetings</h2>
          <div className="view-toggle">
            <button
              className={view === 'list' ? 'toggle-active' : 'toggle'}
              onClick={() => setView('list')}
            >
              List
            </button>
            <button
              className={view === 'calendar' ? 'toggle-active' : 'toggle'}
              onClick={() => setView('calendar')}
            >
              Calendar
            </button>
          </div>
        </div>

        {view === 'calendar' ? (
          <>
            <MeetingCalendar meetings={meetings} onSelectMeeting={setSelectedMeeting} />
            {selectedMeeting && (
              <div className="meeting-detail">
                <strong>{selectedMeeting.title}</strong>
                <span className="badge">{selectedMeeting.status}</span>
                <div>
                  {new Date(selectedMeeting.startTime).toLocaleString()} → {new Date(selectedMeeting.endTime).toLocaleString()}
                </div>
                <div>
                  Organizer: {selectedMeeting.organizer.name} · Participant: {selectedMeeting.participant.name}
                </div>
                <div className="meeting-actions">
                  {selectedMeeting.status === 'pending' &&
                    String(selectedMeeting.participant._id) === String(user._id) && (
                      <>
                        <button onClick={() => respond(selectedMeeting._id, 'accept')}>Accept</button>
                        <button onClick={() => respond(selectedMeeting._id, 'reject')} className="danger">Reject</button>
                      </>
                    )}
                  {selectedMeeting.status === 'accepted' && (
                    <Link to={`/video-call/${selectedMeeting.roomId}`} className="button-link">Join call</Link>
                  )}
                  <button onClick={() => setSelectedMeeting(null)}>Close</button>
                </div>
              </div>
            )}
          </>
        ) : (
        <>
        {meetings.length === 0 && <p>No meetings yet.</p>}
        <ul className="meeting-list">
          {meetings.map((m) => {
            const isParticipant = String(m.participant._id) === String(user._id);
            return (
              <li key={m._id} className={`meeting-item status-${m.status}`}>
                <div>
                  <strong>{m.title}</strong>
                  <span className="badge">{m.status}</span>
                  <div>
                    {new Date(m.startTime).toLocaleString()} → {new Date(m.endTime).toLocaleString()}
                  </div>
                  <div>Organizer: {m.organizer.name} · Participant: {m.participant.name}</div>
                  {m.notes && <div className="notes">{m.notes}</div>}
                </div>
                <div className="meeting-actions">
                  {m.status === 'pending' && isParticipant && (
                    <>
                      <button onClick={() => respond(m._id, 'accept')}>Accept</button>
                      <button onClick={() => respond(m._id, 'reject')} className="danger">Reject</button>
                    </>
                  )}
                  {m.status === 'accepted' && (
                    <Link to={`/video-call/${m.roomId}`} className="button-link">Join call</Link>
                  )}
                  {['pending', 'accepted'].includes(m.status) && (
                    <button onClick={() => cancel(m._id)} className="danger">Cancel</button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        </>
        )}
      </div>
    </div>
  );
}
