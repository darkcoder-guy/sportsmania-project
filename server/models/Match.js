const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema({
  teamA: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
  teamB: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
  date: { type: Date, required: true },
  time: { type: String, default: '10:00 AM' },
  status: { type: String, enum: ['scheduled', 'live', 'finished', 'cancelled'], default: 'scheduled' },
  sport: { type: String, default: 'Cricket' },
  level: { type: String, enum: ['international_t20', 'college_cricket'] },
  venue: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Match', matchSchema);
