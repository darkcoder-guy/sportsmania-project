# 🏏 College Cricket Demo - Supabase Edition

## Overview
Simple working demo for **College Cricket ONLY** using **Supabase** (Bolt's database).

### Features
✅ Create teams for College Cricket
✅ Add new players and assign to teams
✅ Select existing players for team squads
✅ Single match scheduling
✅ Batch scheduling with Round-Robin generator (up to 5 teams)
✅ View all fixtures in a table

---

## 🚀 Quick Start

### Step 1: Start Frontend
```bash
npm run dev
```

**Opens at:** http://localhost:5173

That's it! Supabase is already configured and running.

---

## 📖 How to Use

### 1. Login
- Use your admin credentials
- Navigate to Admin Dashboard

### 2. Create Teams (Teams Tab)
1. Click **"Create Team"** button
2. Enter team name (e.g., "Warriors CC")
3. Click **"Create Team"**
4. Team card appears with "Manage Squad" button

### 3. Add Players to Squad

#### Option A: Add NEW Player
1. Click **"Manage Squad"** on any team
2. Under "Add New Player":
   - Enter player name
   - Click **"Add Player"**
3. Player is created in database AND added to squad
4. Squad count updates automatically

#### Option B: Add EXISTING Player to Squad
1. Click **"Manage Squad"** on any team
2. Under "Add Existing Player to Squad":
   - Select a player from dropdown
   - Click **"Add to Squad"**
3. Player is added to this team's squad
4. Squad count updates automatically

### 4. Remove Players from Squad
1. In the expanded squad panel
2. Click the trash icon next to any player
3. Confirm removal
4. Player is removed from squad (but stays in database)

### 5. Schedule Matches (Schedule Tab)

#### Single Match:
1. Select mode: **"Single Match"**
2. Choose Team 1 from dropdown
3. Choose Team 2 from dropdown
4. Select match date
5. (Optional) Enter venue
6. Click **"Schedule Match"**
7. Match appears in fixtures table below

#### Round-Robin Tournament:
1. Select mode: **"Batch (up to 5 teams)"**
2. Click on teams to select them (blue border = selected)
   - Or click **"Select All"** / **"Clear"**
   - Maximum 5 teams allowed
3. Click **"Generate Round-Robin for Selected Teams"**
4. All fixtures generated automatically (every team plays every other team once)
5. Matches appear in fixtures table with dates 2 days apart

### 6. View Fixtures
- Scroll down to see **"Generated Fixtures"** table
- Shows: #, Team A, Team B, Date, Venue, Status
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
   - Warriors: Click "Manage Squad"
     - Add new: "John Doe", "Jane Smith", "Mike Johnson"
     - Shows 3 players in squad
   - Knights: Add 3-4 players
   - Thunder: Add 3-4 players
   - Lions: Add 3-4 players

3. **Add Existing Player to Multiple Teams**
   - Create a new player on Warriors: "Alex Star"
   - Go to Knights, open "Manage Squad"
   - Select "Alex Star" from dropdown under "Add Existing Player"
   - Now "Alex Star" is in both Warriors and Knights squads

4. **Schedule Single Match**
   - Warriors CC vs Knights CC
   - Date: Tomorrow
   - Shows in fixtures table

5. **Generate Round-Robin**
   - Switch to "Batch" mode
   - Select all 4 teams
   - Click "Generate Round-Robin"
   - 6 matches created automatically:
     * Warriors vs Knights
     * Warriors vs Thunder
     * Warriors vs Lions
     * Knights vs Thunder
     * Knights vs Lions
     * Thunder vs Lions

6. **View Complete Schedule**
   - 7 total matches (1 manual + 6 round-robin)
   - All listed in fixtures table

---

## 🗄️ Database (Supabase)

### Tables Used

#### teams
```sql
- id (uuid)
- name (text)
- sport_id (uuid) → references sports(id)
- section (text) = 'college_cricket'
- created_at (timestamptz)
```

#### players
```sql
- id (uuid)
- player_id (integer) - random ID
- player_name (text)
- sport (text) = 'Cricket'
- created_at (timestamptz)
```

#### squad_assignments
```sql
- id (uuid)
- team_id (uuid) → references teams(id)
- player_id (uuid) → references players(id)
- assigned_at (timestamptz)
```

#### matches
```sql
- id (uuid)
- team1_id (uuid) → references teams(id)
- team2_id (uuid) → references teams(id)
- match_date (timestamptz)
- venue (text)
- status (text) = 'scheduled'
- sport_id (uuid) → references sports(id)
- section (text) = 'college_cricket'
- created_at (timestamptz)
```

#### sports
```sql
- id (uuid)
- name (text) = 'Cricket'
- description (text)
- created_at (timestamptz)
```

---

## 🔧 Key Concepts

### Squad Assignments
- A **player** can be in multiple team squads
- Each team has its own squad via `squad_assignments` table
- Deleting a squad assignment removes player from that team only
- The player remains in the database

### Round-Robin Algorithm
For n teams:
- Total matches = n × (n-1) / 2
- Examples:
  * 2 teams = 1 match
  * 3 teams = 3 matches
  * 4 teams = 6 matches
  * 5 teams = 10 matches

### Match Scheduling
- Matches scheduled 2 days apart
- All matches default to 10:00 AM
- Default venue: "College Ground"
- Status: "scheduled"

---

## 🎨 UI Features

### Teams Page
- Clean card layout
- Expandable squad management panels
- Two ways to add players:
  1. Create new player
  2. Add existing player
- Squad count display
- Delete teams and players

### Schedule Page
- Two modes: Single Match and Batch
- Visual team selection with checkboxes
- "Select All" / "Clear" buttons
- Maximum 5 teams for batch scheduling
- Fixtures table with all match details

### Color Scheme
- Background: Dark slate (slate-900, slate-800, slate-700)
- Accents: Blue for primary actions
- Success: Green for batch/round-robin
- Danger: Red for delete actions
- Selected: Blue border/background

---

## 🐛 Troubleshooting

### Teams not showing?
- Check Supabase connection in `.env`
- Verify `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`

### Players not appearing in dropdown?
- Make sure players are created first
- Check that sport='Cricket' for players

### Round-robin not working?
- Select at least 2 teams
- Maximum 5 teams allowed
- Check browser console for errors

### Can't delete team?
- Squad assignments are deleted automatically
- Check browser console for permission errors

---

## ✅ What's Working

✅ Create College Cricket teams (Supabase)
✅ Add new players to database
✅ Assign players to team squads
✅ Multi-team player assignments
✅ Remove players from squads
✅ Schedule single matches
✅ Generate round-robin tournaments (up to 5 teams)
✅ View all fixtures in table
✅ Delete teams and matches
✅ Real-time UI updates
✅ No MongoDB required!

---

## 🚫 What's Disabled (For This Demo)

❌ International T20 (commented out)
❌ CSV player import (commented out)
❌ Football & Basketball (not in scope)
❌ MongoDB backend (not used)
❌ Player roles (simplified for demo)
❌ Search functionality (removed)

---

## 📝 Notes

- **Teams Tab**: Shows College Cricket teams only
- **Schedule Tab**: Single Match and Batch modes only
- **Batch Limit**: Maximum 5 teams (to keep it simple)
- **Round-Robin**: Automatically schedules all team combinations
- **Dates**: Matches scheduled 2 days apart starting from today
- **Venue**: Defaults to "College Ground"
- **Database**: Everything stored in Supabase (Bolt's database)
- **No MongoDB**: Completely removed from this demo

---

## 🔄 Quick Reset (Clear All Data)

To start fresh, run these queries in Supabase SQL Editor:

```sql
-- Delete all squad assignments
DELETE FROM squad_assignments WHERE team_id IN (
  SELECT id FROM teams WHERE section = 'college_cricket'
);

-- Delete all matches
DELETE FROM matches WHERE section = 'college_cricket';

-- Delete all college cricket teams
DELETE FROM teams WHERE section = 'college_cricket';

-- (Optional) Delete all cricket players
DELETE FROM players WHERE sport = 'Cricket';
```

---

## 🎉 Demo Complete!

You now have a fully working College Cricket management system using Supabase with:
- Team creation
- Player management (create new + assign existing)
- Squad assignments
- Match scheduling
- Round-robin tournament generation
- No MongoDB required!

Perfect for demonstrating basic sports management functionality with Bolt's database! 🏏

---

## 🆚 Differences from MongoDB Version

### What Changed:
- ✅ Uses **Supabase** instead of MongoDB
- ✅ No backend server needed (frontend-only)
- ✅ Player management simplified
- ✅ Squad assignments via junction table
- ✅ Real-time sync with database
- ✅ No player roles (simplified)
- ✅ Removed search bar

### What Stayed the Same:
- ✅ College Cricket focus
- ✅ Single Match scheduling
- ✅ Batch Round-Robin generation
- ✅ Fixtures table display
- ✅ Clean, simple UI

---

## 🚀 Technology Stack

**Frontend:** React + TypeScript + TailwindCSS  
**Database:** Supabase (PostgreSQL)  
**Icons:** Lucide React  
**State:** React Hooks  
**Styling:** TailwindCSS  
**Build:** Vite  

**No MongoDB! No Express! Just Supabase!** 🎯
