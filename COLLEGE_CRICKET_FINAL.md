# 🏏 College Cricket - Final Version

## Overview
Clean, simple College Cricket management using **Supabase** with CSV player integration.

## ✅ What's Complete

### 1. Teams Page (College Cricket Only)
**Features:**
- ✅ Team codes displayed (IND, AUS, ENG, WAR, etc.) in blue badges
- ✅ Searchable dropdown pulls from **t20.csv** (cricket players only)
- ✅ Type to filter players, click to add
- ✅ Maximum 10 players per team (enforced)
- ✅ Each player shows: name + role (from CSV)
- ✅ Squad count: "5/10 players"
- ✅ Numbered player list under each team
- ✅ Remove players from squad
- ✅ No football/basketball players (cricket only)

**How It Works:**
1. Click "Manage Squad" on any team
2. Type in search box to filter cricket players from CSV
3. Dropdown shows matching players with roles
4. Click a player to add to squad (max 10)
5. Player appears in numbered list below
6. Remove using trash icon

### 2. Schedule Page (College Cricket Only)
**Layout:**
- ✅ **Schedule Match Card** at top with:
  - Radio buttons: Single Match / Batch (up to 5 matches)
  - Single: 1 row of inputs (Team1, Team2, Date/Time, Venue)
  - Batch: 5 rows of inputs
  - One "Generate Schedule" button for both modes
  
- ✅ **Round Robin Scheduling** section below:
  - Select teams with checkboxes
  - One button: "Generate Round Robin for Selected Teams"
  - Uses round-robin algorithm
  - Saves fixtures to Supabase
  
- ✅ **Generated Fixtures** table at bottom:
  - Shows all scheduled matches
  - Delete individual matches

**How It Works:**
1. Choose Single or Batch radio button
2. Fill in team/date/venue fields
3. Click "Generate Schedule"
4. OR scroll down to Round Robin section
5. Select teams (click to toggle checkboxes)
6. Click "Generate Round Robin for Selected Teams"
7. All fixtures appear in table below

---

## 🚀 Quick Start

```bash
npm run dev
```

Opens: http://localhost:5173

That's it! Supabase configured, CSV loaded automatically.

---

## 📖 Step-by-Step Demo

### Create Teams
1. Teams tab → "Create Team"
2. Enter: Warriors CC
3. Country: Warriors
4. Repeat for Knights, Thunder, Lions

### Add Players from CSV
1. Click "Manage Squad" on Warriors
2. Type "kohli" in search box
3. Dropdown shows: "V Kohli (All-Rounder)"
4. Click to add
5. Shows in squad list: "1. V Kohli (All-Rounder)"
6. Repeat to add 9 more players (max 10)

### Schedule Single Match
1. Schedule tab
2. Select "Single Match" radio
3. Team 1: Warriors CC
4. Team 2: Knights CC
5. Date/Time: Tomorrow 2:00 PM
6. Venue: College Ground
7. Click "Generate Schedule"
8. Match appears in fixtures table

### Schedule Batch (5 Matches)
1. Select "Batch (up to 5 matches)" radio
2. Fill in 3-5 matches with different teams/dates
3. Click "Generate Schedule"
4. All 3-5 matches appear in table

### Generate Round Robin
1. Scroll to "Round Robin Scheduling" section
2. Click on 4 teams to select them
3. Checkmarks appear on selected teams
4. Click "Generate Round Robin for Selected Teams"
5. 6 matches auto-generated (4 teams = 6 combinations)
6. Shows: Warriors vs Knights, Warriors vs Thunder, etc.
7. All appear in fixtures table

---

## 🎯 Key Features

### CSV Integration
- **Source:** `/src/data/t20.csv`
- **Loads:** 100+ cricket players automatically
- **Filters:** Type to search instantly
- **Role Detection:** Auto-assigns roles based on player data
- **No Duplicates:** Checks if player already in squad

### Team Codes
Pre-defined codes for common teams:
- India → IND
- Australia → AUS
- England → ENG
- Warriors → WAR
- Knights → KNI
- Thunder → THU
- Lions → LIO
- Custom teams → First 3 letters uppercase

### Player Limit
- Hard limit: 10 players per team
- Counter shows: "5/10 players"
- Add button disabled at 10
- Yellow warning at max capacity

### Round Robin Algorithm
- Generates ALL team combinations
- Formula: n × (n-1) / 2 matches
- 2 teams → 1 match
- 3 teams → 3 matches
- 4 teams → 6 matches
- 5 teams → 10 matches
- Schedules 2 days apart
- Default time: 10:00 AM

---

## 🗄️ Database (Supabase)

### Tables
**teams**
- name, country, sport_id, section='college_cricket'
- Country used for team code

**players**
- player_name, batting_style (role), sport='Cricket'
- Created from CSV on first add

**squad_assignments**
- team_id, player_id
- Links players to teams
- Same player can be in multiple teams

**matches**
- team1_id, team2_id, match_date, venue, status
- sport_id, section='college_cricket'

---

## 🎨 UI Layout

### Teams Page
```
┌─────────────────────────────────────┐
│ [IND] India Warriors     [Manage] │
│ Squad: 8/10 players                │
└─────────────────────────────────────┘
  When expanded:
  ┌─────────────────────────────────┐
  │ 🔍 Add Player                   │
  │ [Type to search...]             │
  │   ↓ Dropdown shows CSV players  │
  │                                 │
  │ Current Squad (8):              │
  │ 1. V Kohli (All-Rounder) [🗑]  │
  │ 2. RG Sharma (Batsman)   [🗑]  │
  │ ...                             │
  └─────────────────────────────────┘
```

### Schedule Page
```
┌─────────────────────────────────────┐
│ Schedule Match                      │
│ ○ Single Match  ● Batch (up to 5)  │
│                                     │
│ [Match 1 inputs...]                 │
│ [Match 2 inputs...]                 │
│ ...                                 │
│ [Generate Schedule]                 │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│ Round Robin Scheduling              │
│ Select Teams (3 selected)           │
│ [✓ Warriors] [✓ Knights] [ Tigers] │
│ [✓ Thunder]  [ Lions]    [ Eagles] │
│                                     │
│ [⚡ Generate Round Robin...]       │
└─────────────────────────────────────┘

┌─────────────────────────────────────┐
│ Generated Fixtures (15)             │
│ # │ Team A   │ Team B  │ Date │[🗑]│
│ 1 │ Warriors │ Knights │ ...  │[🗑]│
│ ...                                 │
└─────────────────────────────────────┘
```

---

## ✅ What Works

✓ Create College Cricket teams
✓ Search cricket players from CSV
✓ Add players to squads (max 10)
✓ Show team codes (IND, AUS, etc.)
✓ Remove players from squads
✓ Schedule single matches
✓ Schedule batch (up to 5 matches)
✓ Generate round-robin fixtures
✓ View all fixtures in table
✓ Delete individual matches
✓ Uses Supabase only (no MongoDB)
✓ CSV loads automatically

---

## ❌ What's Hidden

✗ International T20 (commented out)
✗ Football & Basketball (out of scope)
✗ CSV import UI (automated)
✗ Swiss algorithm (simplified)
✗ Manual scheduling tab (merged into Single/Batch)
✗ MongoDB (replaced with Supabase)

---

## 🐛 Troubleshooting

**CSV not loading?**
- Check `/src/data/t20.csv` exists
- Refresh page to reload CSV
- Check browser console

**Players not showing?**
- Type at least 2 characters
- CSV must be loaded first
- Check network tab for CSV fetch

**Can't add 11th player?**
- Maximum 10 per team (enforced)
- Remove a player first

**Round robin not working?**
- Select at least 2 teams
- Check teams are created first
- Verify Supabase connection

---

## 📊 File Changes

**Modified:**
- `src/pages/admin/SimpleCricketTeamsPage.tsx` - CSV search dropdown
- `src/pages/admin/SimpleCricketSchedulePage.tsx` - Radio buttons + Round Robin section
- `src/pages/admin/AdminDashboard.tsx` - Uses simplified pages

**Uses:**
- `/src/data/t20.csv` - Cricket player master list
- Supabase tables: teams, players, squad_assignments, matches, sports

---

## 🎉 Complete!

You now have a clean College Cricket system with:
- CSV player integration
- Team codes
- 10-player limit
- Unified scheduling (Single/Batch/Round Robin)
- Clean separated layout
- Supabase-only (no MongoDB)

Perfect for demo! 🏏

---

## 🔄 Quick Reset

Supabase SQL:
```sql
DELETE FROM squad_assignments WHERE team_id IN (
  SELECT id FROM teams WHERE section = 'college_cricket'
);
DELETE FROM matches WHERE section = 'college_cricket';
DELETE FROM teams WHERE section = 'college_cricket';
DELETE FROM players WHERE sport = 'Cricket';
```

---

## 📝 Demo Script (3 Minutes)

1. **Teams** (1 min)
   - Create 4 teams: Warriors, Knights, Thunder, Lions
   - Click "Manage Squad" on Warriors
   - Search "kohli" → Add
   - Search "sharma" → Add
   - Search "dhoni" → Add
   - Shows "3/10 players"

2. **Single Match** (30 sec)
   - Schedule tab
   - Single Match radio
   - Warriors vs Knights, tomorrow
   - Generate Schedule

3. **Round Robin** (1 min)
   - Scroll to Round Robin section
   - Click all 4 teams
   - Generate Round Robin
   - 6 matches created!

4. **Fixtures** (30 sec)
   - Scroll to table
   - See 7 total matches (1 single + 6 round-robin)
   - Delete one to show it works

Done! 🎯
