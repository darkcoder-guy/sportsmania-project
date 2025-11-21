# 🏆 Multi-Sport System Complete

## Overview
Duplicate system for Cricket, Football, and Basketball using the same team and scheduling structure.

## ✅ What's Complete

### Sports Supported
1. **🏏 Cricket** - College Cricket
2. **⚽ Football** - College Football  
3. **🏀 Basketball** - College Basketball

### Pages Created (Per Sport)

#### Teams Pages
- `SimpleCricketTeamsPage.tsx` ✅
- `FootballTeamsPage.tsx` ✅
- `BasketballTeamsPage.tsx` ✅

**Features (All Sports):**
- Create teams
- CSV player search with team codes
- Add custom players (name + role dropdown)
- 10-player limit per team
- Squad management
- Remove players

**Sport-Specific Roles:**

**Cricket:**
- Forward
- Midfielder  
- Goalkeeper

**Football:**
- Forward
- Midfielder
- Goalkeeper

**Basketball:**
- Guard
- Forward
- Center

**CSV Data Files:**
- Cricket: `t20.csv`
- Football: `fifa_players.csv`
- Basketball: `PlayerIndex_nba_stats.csv`

#### Scheduling Pages
- `SimpleCricketSchedulePage.tsx` ✅
- `FootballSchedulePage.tsx` ✅
- `BasketballSchedulePage.tsx` ✅

**Features (All Sports):**
- Two modes: Single Match / Batch (up to 5 matches)
- Manual Schedule button (uses form)
- AI Round Robin Schedule button (generates all fixtures)
- Generated Fixtures table
- Delete matches

### Admin Dashboard Integration
**Sport Switcher:**
- Dropdown at top of dashboard
- Switch between Cricket / Football / Basketball
- Saves selection to localStorage
- Automatically shows correct Teams/Schedule pages

**Routes:**
- Home → Same for all sports
- Teams → Shows sport-specific teams page
- Schedule → Shows sport-specific schedule page
- All Matches → Same for all sports
- Live → Same for all sports
- Finished → Same for all sports

---

## 🗄️ Database Structure

### Tables (Shared)
All sports use the same Supabase tables:

**sports**
- id, name ('Cricket', 'Football', 'Basketball')

**teams**
- id, name, country, sport_id, section
- section values: 'college_cricket', 'college_football', 'college_basketball'

**players**
- id, player_name, batting_style (role), sport

**squad_assignments**
- team_id, player_id

**matches**
- team1_id, team2_id, match_date, venue, status
- sport_id, section

---

## 🎮 How It Works

### Admin Flow
1. Login as admin
2. See sport switcher dropdown: Cricket / Football / Basketball
3. Select "Football"
4. Click "Teams" tab → Shows FootballTeamsPage
5. Click "Schedule" tab → Shows FootballSchedulePage
6. Switch to "Basketball" → Shows Basketball pages
7. Switch to "Cricket" → Shows Cricket pages

### Teams Page (Any Sport)
1. Create teams (e.g., "Wildcats", "Raptors", "Lions")
2. Click "Manage Squad"
3. Search CSV for players by name
4. Or add custom player with name + role
5. Players show in numbered list (max 10)
6. Remove players with trash icon

### Schedule Page (Any Sport)
1. Select "Single Match" or "Batch"
2. Fill in Team1, Team2, Date/Time, Venue
3. Click "Manual Schedule" → Creates those matches
4. OR click "AI Round Robin Schedule" → Creates fixtures for ALL teams in that sport
5. All fixtures appear in table below

---

## 📊 Key Differences Between Sports

| Feature | Cricket | Football | Basketball |
|---------|---------|----------|------------|
| CSV File | t20.csv | fifa_players.csv | PlayerIndex_nba_stats.csv |
| Section | college_cricket | college_football | college_basketball |
| Role 1 | Forward | Forward | Guard |
| Role 2 | Midfielder | Midfielder | Forward |
| Role 3 | Midfielder | Goalkeeper | Forward |
| Role 4 | Goalkeeper | - | Center |
| Team Codes | IND, AUS, ENG | Country codes | Team codes |

---

## 🚀 Quick Demo (Any Sport)

### Football Example
1. Switch to Football in dropdown
2. Teams tab → Create "Tigers FC", "Lions FC", "Eagles FC"
3. Click "Manage Squad" on Tigers
4. Search "Messi" → Add from CSV
5. Add custom: "John Doe" + "Forward" → Add
6. Repeat for Lions and Eagles
7. Schedule tab → Click "AI Round Robin Schedule"
8. 3 matches auto-generated!
9. Table shows all fixtures

### Basketball Example
1. Switch to Basketball
2. Teams tab → Create "Bulls", "Lakers", "Warriors"
3. Add players from NBA CSV or custom
4. Schedule tab → Select "Single Match"
5. Bulls vs Lakers, tomorrow 7:00 PM
6. Click "Manual Schedule"
7. Match appears in table

---

## 🎯 Technical Implementation

### File Structure
```
src/pages/admin/
  ├── SimpleCricketTeamsPage.tsx
  ├── SimpleCricketSchedulePage.tsx
  ├── FootballTeamsPage.tsx
  ├── FootballSchedulePage.tsx
  ├── BasketballTeamsPage.tsx
  ├── BasketballSchedulePage.tsx
  └── AdminDashboard.tsx (routes all sports)

src/contexts/
  └── AdminSportContext.tsx (Cricket|Football|Basketball)

src/data/
  ├── t20.csv
  ├── fifa_players.csv
  └── PlayerIndex_nba_stats.csv
```

### Sport Switching Logic
```typescript
// AdminDashboard.tsx
const { selectedSport } = useAdminSport();

{activeTab === 'teams' && (
  selectedSport === 'Cricket' ? <SimpleCricketTeamsPage /> :
  selectedSport === 'Football' ? <FootballTeamsPage /> :
  <BasketballTeamsPage />
)}

{activeTab === 'scheduling' && (
  selectedSport === 'Cricket' ? <SimpleCricketSchedulePage /> :
  selectedSport === 'Football' ? <FootballSchedulePage /> :
  <BasketballSchedulePage />
)}
```

### Database Queries
Each sport page ensures its sport exists:
```typescript
// e.g., FootballTeamsPage.tsx
const ensureFootballSport = async () => {
  let { data: sport } = await supabase
    .from('sports')
    .select('id')
    .eq('name', 'Football')
    .maybeSingle();
    
  if (!sport) {
    const { data: newSport } = await supabase
      .from('sports')
      .insert({ name: 'Football', description: 'Football sport' })
      .select('id')
      .single();
    sport = newSport;
  }
  
  setFootballSportId(sport.id);
};
```

Then filters all queries:
```typescript
.eq('sport_id', footballSportId)
.eq('section', 'college_football')
```

---

## ✅ Build Status

```
✓ 1570 modules transformed
✓ built in 7.61s
```

**Files Added:** 4 new pages
- FootballTeamsPage.tsx
- FootballSchedulePage.tsx
- BasketballTeamsPage.tsx
- BasketballSchedulePage.tsx

**Files Modified:** 1
- AdminDashboard.tsx (added sport routing)

---

## 🎉 Complete Feature Set

### Cricket (College Cricket)
✓ Teams with 10-player squads
✓ CSV: t20.csv (Kohli, Sharma, etc.)
✓ Roles: Forward, Midfielder, Goalkeeper
✓ Manual + AI Round Robin scheduling
✓ Generated fixtures table

### Football (College Football)
✓ Teams with 10-player squads
✓ CSV: fifa_players.csv (Messi, Ronaldo, etc.)
✓ Roles: Forward, Midfielder, Goalkeeper
✓ Manual + AI Round Robin scheduling
✓ Generated fixtures table

### Basketball (College Basketball)
✓ Teams with 10-player squads
✓ CSV: PlayerIndex_nba_stats.csv (LeBron, Curry, etc.)
✓ Roles: Guard, Forward, Center
✓ Manual + AI Round Robin scheduling
✓ Generated fixtures table

---

## 🔧 How to Use

```bash
npm run dev
```

1. Login as admin
2. See sport dropdown in top-right (Cricket/Football/Basketball)
3. Select any sport
4. Teams tab → Create teams, add players
5. Schedule tab → Create matches (Manual or AI)
6. Switch sports anytime!

---

## 📝 Summary

Created a complete multi-sport system by duplicating the Cricket functionality for Football and Basketball. All three sports have identical features:
- Team management
- CSV player import
- Custom player addition
- Squad management (10 max)
- Single/Batch match scheduling
- AI Round Robin tournament generation
- Fixtures management

The system intelligently switches between sports using the AdminSportContext, showing the appropriate teams and scheduling pages for each sport while sharing common pages like Live Matches and Finished Matches.

Perfect for managing multiple college sports leagues! 🏆
