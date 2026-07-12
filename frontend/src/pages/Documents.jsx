import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api, { API_URL } from '../services/api';
import PdfPreview from '../components/PdfPreview';

export default function Documents() {
  const { user } = useAuth();
  const [docs, setDocs] = useState([]);
  const [users, setUsers] = useState([]);
  const [title, setTitle] = useState('');
  const [file, setFile] = useState(null);
  const [shareWith, setShareWith] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [signingId, setSigningId] = useState(null);
  const [signatureFile, setSignatureFile] = useState(null);

  const loadDocs = () => api.get('/documents').then((res) => setDocs(res.data));

  useEffect(() => {
    loadDocs();
    api.get('/users').then((res) => setUsers(res.data.filter((u) => u._id !== user._id)));
  }, [user._id]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return setError('Please choose a file');
    setError('');
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', title || file.name);
      formData.append('sharedWith', JSON.stringify(shareWith));
      await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setTitle('');
      setFile(null);
      setShareWith([]);
      loadDocs();
    } catch (err) {
      setError(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSign = async (docId) => {
    if (!signatureFile) return;
    const formData = new FormData();
    formData.append('signature', signatureFile);
    await api.post(`/documents/${docId}/sign`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    setSigningId(null);
    setSignatureFile(null);
    loadDocs();
  };

  const handleDelete = async (docId) => {
    await api.delete(`/documents/${docId}`);
    loadDocs();
  };

  return (
    <div className="page">
      <h1>Document Processing Chamber</h1>

      <div className="card">
        <h2>Upload a document</h2>
        {error && <div className="error-banner">{error}</div>}
        <form onSubmit={handleUpload} className="grid-form">
          <label className="span-2">Title
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Term Sheet v1" />
          </label>
          <label className="span-2">File (PDF/DOC/DOCX/image, max 10MB)
            <input type="file" onChange={(e) => setFile(e.target.files[0])} required />
          </label>
          <label className="span-2">Share with
            <select
              multiple
              value={shareWith}
              onChange={(e) => setShareWith(Array.from(e.target.selectedOptions, (o) => o.value))}
            >
              {users.map((u) => (
                <option key={u._id} value={u._id}>{u.name} ({u.role})</option>
              ))}
            </select>
          </label>
          <button type="submit" disabled={uploading} className="span-2">
            {uploading ? 'Uploading…' : 'Upload document'}
          </button>
        </form>
      </div>

      <div className="card">
        <h2>Your documents</h2>
        {docs.length === 0 && <p>No documents yet.</p>}
        <ul className="doc-list">
          {docs.map((d) => (
            <li key={d._id} className="doc-item">
              <div>
                <strong>{d.title}</strong>
                <span className="badge">{d.status}</span>
                <div>Uploaded by {d.uploadedBy.name} · v{d.version}</div>
                <a href={`${API_URL}${d.filePath}`} target="_blank" rel="noreferrer">View / download</a>
                {d.fileType === 'application/pdf' && (
                  <PdfPreview fileUrl={`${API_URL}${d.filePath}`} />
                )}
                {d.signature?.signedAt && (
                  <div className="notes">Signed {new Date(d.signature.signedAt).toLocaleString()}</div>
                )}
              </div>
              <div className="doc-actions">
                {d.status !== 'signed' && (
                  signingId === d._id ? (
                    <>
                      <input type="file" accept="image/*" onChange={(e) => setSignatureFile(e.target.files[0])} />
                      <button onClick={() => handleSign(d._id)}>Confirm signature</button>
                      <button onClick={() => setSigningId(null)}>Cancel</button>
                    </>
                  ) : (
                    <button onClick={() => setSigningId(d._id)}>Sign document</button>
                  )
                )}
                {String(d.uploadedBy._id) === String(user._id) && (
                  <button onClick={() => handleDelete(d._id)} className="danger">Delete</button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
