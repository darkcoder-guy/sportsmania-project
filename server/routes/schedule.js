const express = require('express');
const router = express.Router();
const Match = require('../models/Match');
const Team = require('../models/Team');

router.post('/single', async (req, res) => {
  try {
    const { team1Id, team2Id, date, venue, level, sport } = req.body;

    if (!team1Id || !team2Id) {
      return res.status(400).json({
        success: false,
        error: 'Both team IDs are required'
      });
    }

    if (team1Id === team2Id) {
      return res.status(400).json({
        success: false,
        error: 'Teams must be different'
      });
    }

    if (!date) {
      return res.status(400).json({
        success: false,
        error: 'Match date is required'
      });
    }

    const [team1, team2] = await Promise.all([
      Team.findById(team1Id),
      Team.findById(team2Id)
    ]);

    if (!team1 || !team2) {
      return res.status(404).json({
        success: false,
        error: 'One or both teams not found'
      });
    }

    const matchDate = new Date(date);
    matchDate.setHours(10, 0, 0, 0);

    const match = new Match({
      teamA: team1Id,
      teamB: team2Id,
      date: matchDate,
      time: '10:00 AM',
      status: 'scheduled',
      sport: sport || 'Cricket',
      level: level || 'college_cricket',
      venue: venue || 'College Ground'
    });

    await match.save();

    const populatedMatch = await Match.findById(match._id)
      .populate('teamA', 'name level')
      .populate('teamB', 'name level');

    res.status(201).json({
      success: true,
      data: populatedMatch
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/round-robin', async (req, res) => {
  try {
    const { teamIds, level, startDate } = req.body;

    if (!teamIds || teamIds.length < 2) {
      return res.status(400).json({
        success: false,
        error: 'At least 2 teams are required for round-robin scheduling'
      });
    }

    const teams = await Team.find({ _id: { $in: teamIds } });

    if (teams.length !== teamIds.length) {
      return res.status(400).json({
        success: false,
        error: 'Some team IDs are invalid'
      });
    }

    const matches = [];
    const baseDate = startDate ? new Date(startDate) : new Date();
    baseDate.setHours(10, 0, 0, 0);

    let dayCounter = 0;

    for (let i = 0; i < teams.length; i++) {
      for (let j = i + 1; j < teams.length; j++) {
        const matchDate = new Date(baseDate);
        matchDate.setDate(matchDate.getDate() + dayCounter);

        const match = new Match({
          teamA: teams[i]._id,
          teamB: teams[j]._id,
          date: matchDate,
          time: '10:00 AM',
          status: 'scheduled',
          sport: 'Cricket',
          level: level || teams[i].level
        });

        matches.push(match);
        dayCounter += 2;
      }
    }

    const savedMatches = await Match.insertMany(matches);

    const populatedMatches = await Match.find({
      _id: { $in: savedMatches.map(m => m._id) }
    })
    .populate('teamA', 'name level')
    .populate('teamB', 'name level');

    res.status(201).json({
      success: true,
      data: populatedMatches,
      count: populatedMatches.length
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/matches', async (req, res) => {
  try {
    const { sport, level, status } = req.query;
    const query = {};

    if (sport) query.sport = sport;
    if (level) query.level = level;
    if (status) query.status = status;

    const matches = await Match.find(query)
      .populate('teamA', 'name level')
      .populate('teamB', 'name level')
      .sort({ date: 1 });

    res.json({ success: true, data: matches });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.delete('/matches/:id', async (req, res) => {
  try {
    const match = await Match.findByIdAndDelete(req.params.id);
    if (!match) {
      return res.status(404).json({ success: false, error: 'Match not found' });
    }
    res.json({ success: true, message: 'Match deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
