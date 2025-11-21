const mongoose = require('mongoose');

const playerSchema = new mongoose.Schema({
  name: { type: String, required: true },
  role: { type: String, enum: ['Batsman', 'Bowler', 'All-Rounder', 'Wicket-Keeper'], default: 'Batsman' }
}, { _id: true });

const teamSchema = new mongoose.Schema({
  name: { type: String, required: true },
  level: { type: String, enum: ['international_t20', 'college_cricket'], default: 'college_cricket' },
  sport: { type: String, default: 'Cricket' },
  players: [playerSchema],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

teamSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Team', teamSchema);
