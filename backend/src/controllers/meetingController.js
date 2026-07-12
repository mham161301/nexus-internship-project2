const Meeting = require('../models/Meeting');
const crypto = require('crypto');

// Checks if a proposed [startTime, endTime] overlaps any existing
// pending/accepted meeting for either the organizer or the participant.
const hasConflict = async (userIds, startTime, endTime, excludeMeetingId = null) => {
  const query = {
    status: { $in: ['pending', 'accepted'] },
    $or: [{ organizer: { $in: userIds } }, { participant: { $in: userIds } }],
    // Overlap condition: existing.start < new.end AND existing.end > new.start
    startTime: { $lt: endTime },
    endTime: { $gt: startTime }
  };
  if (excludeMeetingId) query._id = { $ne: excludeMeetingId };

  const conflict = await Meeting.findOne(query);
  return conflict;
};

// @route POST /api/meetings
const createMeeting = async (req, res) => {
  const { title, participantId, startTime, endTime, notes } = req.body;

  if (!title || !participantId || !startTime || !endTime) {
    return res.status(400).json({ message: 'title, participantId, startTime and endTime are required' });
  }

  const start = new Date(startTime);
  const end = new Date(endTime);

  if (isNaN(start) || isNaN(end) || start >= end) {
    return res.status(400).json({ message: 'Invalid time range' });
  }

  const conflict = await hasConflict([req.user._id, participantId], start, end);
  if (conflict) {
    return res.status(409).json({ message: 'Time slot conflicts with an existing meeting', conflict });
  }

  const meeting = await Meeting.create({
    title,
    organizer: req.user._id,
    participant: participantId,
    startTime: start,
    endTime: end,
    notes: notes || ''
  });

  res.status(201).json(meeting);
};

// @route GET /api/meetings
const getMyMeetings = async (req, res) => {
  const meetings = await Meeting.find({
    $or: [{ organizer: req.user._id }, { participant: req.user._id }]
  })
    .populate('organizer', 'name email role')
    .populate('participant', 'name email role')
    .sort({ startTime: 1 });

  res.json(meetings);
};

// @route PATCH /api/meetings/:id/respond   body: { action: 'accept' | 'reject' }
const respondToMeeting = async (req, res) => {
  const { action } = req.body;
  if (!['accept', 'reject'].includes(action)) {
    return res.status(400).json({ message: "action must be 'accept' or 'reject'" });
  }

  const meeting = await Meeting.findById(req.params.id);
  if (!meeting) return res.status(404).json({ message: 'Meeting not found' });

  if (String(meeting.participant) !== String(req.user._id)) {
    return res.status(403).json({ message: 'Only the invited participant can respond to this meeting' });
  }

  if (action === 'accept') {
    // Re-check conflicts at accept-time in case something else was booked meanwhile
    const conflict = await hasConflict(
      [meeting.organizer, meeting.participant],
      meeting.startTime,
      meeting.endTime,
      meeting._id
    );
    if (conflict) {
      return res.status(409).json({ message: 'This slot now conflicts with another meeting', conflict });
    }
    meeting.status = 'accepted';
    meeting.roomId = crypto.randomBytes(8).toString('hex');
  } else {
    meeting.status = 'rejected';
  }

  await meeting.save();
  res.json(meeting);
};

// @route DELETE /api/meetings/:id
const cancelMeeting = async (req, res) => {
  const meeting = await Meeting.findById(req.params.id);
  if (!meeting) return res.status(404).json({ message: 'Meeting not found' });

  const isOwner = [String(meeting.organizer), String(meeting.participant)].includes(String(req.user._id));
  if (!isOwner) return res.status(403).json({ message: 'Not authorized to cancel this meeting' });

  meeting.status = 'cancelled';
  await meeting.save();
  res.json(meeting);
};

module.exports = { createMeeting, getMyMeetings, respondToMeeting, cancelMeeting };
