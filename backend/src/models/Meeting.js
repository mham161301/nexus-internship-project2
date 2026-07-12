const mongoose = require('mongoose');

const meetingSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    organizer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    participant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'cancelled'],
      default: 'pending'
    },
    notes: { type: String, default: '' },
    roomId: { type: String }
  },
  { timestamps: true }
);

meetingSchema.index({ organizer: 1, startTime: 1, endTime: 1 });
meetingSchema.index({ participant: 1, startTime: 1, endTime: 1 });

module.exports = mongoose.model('Meeting', meetingSchema);
