# 🏏 College Cricket Demo - Quick Start

## Overview
Simple working demo for **College Cricket ONLY** using MongoDB backend.

### Features
✅ Create teams with manual squad management
✅ Add/remove players with roles (Batsman, Bowler, All-Rounder, Wicket-Keeper)
✅ Single match scheduling
✅ Batch scheduling with Round-Robin generator

---

## 🚀 Quick Start

### Step 1: Start MongoDB
```bash
# macOS
brew services start mongodb-community

# Ubuntu/Linux
sudo systemctl start mongodb

# Windows
# Start MongoDB service from Services panel
```

### Step 2: Start Backend Server
```bash
npm run server
```

**Wait for:**
```
✅ MongoDB Connected
🚀 Server running on http://localhost:3001
```

### Step 3: Start Frontend
```bash
npm run dev
```

**Opens at:** http://localhost:5173

---

## 📖 How to Use

### 1. Login
- Use your admin credentials
- Navigate to Admin Dashboard

### 2. Create Teams (Teams Tab)
1. Click **"Create Team"** button
2. Enter team name (e.g., "Warriors CC")
3. Click **"Create Team"**
4. Team card appears with "Edit Squad" button

### 3. Add Players to Squad
1. Click **"Edit Squad"** on any team
2. Enter player name
3. Select role:
   - Batsman
   - Bowler
   - All-Rounder
   - Wicket-Keeper
4. Click **"Add"**
5. Player appears in the squad list below
6. Squad count updates on team card
7. Repeat to add more players

### 4. Schedule Matches (Schedule Tab)

#### Single Match:
1. Select mode: **"Single Match"**
2. Choose Team 1 from dropdown
3. Choose Team 2 from dropdown
4. Select match date
5. (Optional) Enter venue
6. Click **"Schedule Match"**
7. Match appears in fixtures table below

#### Round-Robin Tournament:
1. Select mode: **"Batch"**
2. Click on teams to select them (blue border = selected)
   - Or click **"Select All"**
3. Click **"Generate Round-Robin for Selected Teams"**
4. All fixtures generated automatically (every team plays every other team once)
5. Matches appear in fixtures table with dates 2 days apart

### 5. View Fixtures
- Scroll down to see **"Generated Fixtures"** table
- Shows: Round #, Team A, Team B, Date, Time, Status
- Click trash icon to delete any match

---

## 🎯 Demo Flow (5 Minutes)

### Step-by-Step Demo:

1. **Create 4 Teams**
   - Warriors CC
   - Knights CC
   - Thunder CC
   - Lions CC

2. **Add Players to Each Team**
   - Warriors: Add 5-6 players with different roles
   - Knights: Add 5-6 players
   - Thunder: Add 5-6 players
   - Lions: Add 5-6 players

3. **Schedule Single Match**
   - Warriors CC vs Knights CC
   - Date: Tomorrow
   - Shows in fixtures table

4. **Generate Round-Robin**
   - Select all 4 teams
   - Click "Generate Round-Robin"
   - 6 matches created automatically:
     * Warriors vs Knights
     * Warriors vs Thunder
     * Warriors vs Lions
     * Knights vs Thunder
     * Knights vs Lions
     * Thunder vs Lions

5. **View Complete Schedule**
   - 7 total matches (1 manual + 6 round-robin)
   - All listed in fixtures table

---

## 🔧 API Endpoints

Backend server provides these endpoints:

### Teams
- `GET /api/teams?sport=Cricket&level=college_cricket` - List all teams
- `POST /api/teams` - Create new team
- `PUT /api/teams/:id` - Update team (add/remove players)
- `DELETE /api/teams/:id` - Delete team

### Scheduling
- `POST /api/schedule/single` - Schedule single match
- `POST /api/schedule/round-robin` - Generate round-robin fixtures
- `GET /api/schedule/matches?sport=Cricket&level=college_cricket` - List matches
- `DELETE /api/schedule/matches/:id` - Delete match

### Health Check
- `GET /api/health` - Check server status

---

## 📊 Data Models

### Team (MongoDB)
```javascript
{
  name: "Warriors CC",
  level: "college_cricket",
  sport: "Cricket",
  players: [
    { name: "John Doe", role: "Batsman" },
    { name: "Jane Smith", role: "Bowler" },
    { name: "Mike Johnson", role: "All-Rounder" },
    { name: "Sarah Wilson", role: "Wicket-Keeper" }
  ]
}
```

### Match (MongoDB)
```javascript
{
  teamA: ObjectId("..."),
  teamB: ObjectId("..."),
  date: Date,
  time: "10:00 AM",
  status: "scheduled",
  sport: "Cricket",
  level: "college_cricket",
  venue: "College Ground"
}
```

---

## 🐛 Troubleshooting

### MongoDB not connected?
```bash
# macOS
brew services start mongodb-community

# Linux
sudo systemctl start mongodb
```

### Port 3001 already in use?
```bash
lsof -ti:3001 | xargs kill -9
npm run server
```

### Frontend can't connect to backend?
- Check backend is running: `npm run server`
- Check VITE_API_URL in `.env` is `http://localhost:3001`
- Restart frontend: `npm run dev`

### Teams not showing?
- Make sure backend is connected to MongoDB
- Check console for errors
- Visit: http://localhost:3001/api/health

---

## ✅ What's Working

✅ Create teams for College Cricket
✅ Add players with roles to any team
✅ Remove players from squads
✅ Schedule single matches
✅ Generate complete round-robin tournament
✅ View all fixtures in table
✅ Delete any match
✅ Real-time UI updates

---

## 🚫 What's Disabled (For This Demo)

❌ International T20 (commented out)
❌ CSV player import (commented out)
❌ Football & Basketball (not in scope)
❌ Supabase features (using MongoDB only)

---

## 📝 Notes

- **Teams Tab**: Shows College Cricket teams only
- **Schedule Tab**: Single Match and Batch modes only
- **Round-Robin**: Automatically schedules all team combinations
- **Dates**: Matches scheduled 2 days apart starting from today
- **Time**: All matches default to 10:00 AM
- **Venue**: Defaults to "College Ground"

---

## 🎉 Demo Complete!

You now have a fully working College Cricket management system with:
- Team creation
- Player squad management
- Match scheduling
- Round-robin tournament generation

Perfect for demonstrating basic sports management functionality! 🏏

---

## 🔄 Quick Reset (Clear All Data)

To start fresh:
```bash
# Connect to MongoDB
mongosh

# Use your database
use sportsmania

# Clear all teams and matches
db.teams.deleteMany({})
db.matches.deleteMany({})
```
