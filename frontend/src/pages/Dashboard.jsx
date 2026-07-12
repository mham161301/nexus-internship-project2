import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function Dashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ bio: '' });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    api.get(`/users/${user._id}`).then((res) => {
      setProfile(res.data);
      setForm({ bio: res.data.bio || '' });
    });
  }, [user._id]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const res = await api.put('/users/me', { bio: form.bio });
      setProfile(res.data);
      setMessage('Profile updated.');
    } finally {
      setSaving(false);
    }
  };

  if (!profile) return <div className="page">Loading profile…</div>;

  return (
    <div className="page">
      <h1>Welcome, {user.name}</h1>
      <p className="subtitle">
        {user.role === 'investor' ? 'Investor Dashboard' : 'Entrepreneur Dashboard'}
      </p>

      <div className="card">
        <h2>Profile</h2>
        <form onSubmit={handleSave}>
          <label>Bio</label>
          <textarea
            rows={4}
            value={form.bio}
            onChange={(e) => setForm({ bio: e.target.value })}
            placeholder="Tell other members about yourself…"
          />
          <button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button>
          {message && <span className="success-text">{message}</span>}
        </form>
      </div>

      <div className="card">
        <h2>Quick links</h2>
        <ul className="quick-links">
          <li><a href="/meetings">Schedule or review meetings</a></li>
          <li><a href="/documents">Upload or sign documents</a></li>
        </ul>
      </div>
    </div>
  );
}
