# SportsMania - Multi-Sport Admin Panel

## ✅ **COMPLETED - Multi-Sport Refactor**

### Overview
Successfully refactored the Admin panel to support Cricket, Football, and Basketball with complete separation of data and functionality. Player and Spectator panels remain unchanged as requested.

---

## 🎯 **Core Features Implemented**

### 1. Sport Switcher at Top of Admin Panel
**Location:** Top of Admin Dashboard

**Design:**
- 3 beautiful pill-style buttons
- Cricket (Trophy icon, Emerald color)
- Football (Circle icon, Blue color)
- Basketball (Dribbble icon, Orange color)
- Active sport highlighted with shadow
- Persists selection in localStorage

**Behavior:**
- Click any sport → All pages instantly filter to that sport
- Selection remembered across page refreshes
- Defaults to Cricket on first visit

---

### 2. Sport-Filtered Pages

All 6 admin pages now filter by selected sport:

#### **Home Page**
- Dashboard stats for selected sport only
- Total Matches, Live Matches, Total Teams, Finished Matches
- Welcome message shows current sport
- Real-time updates when switching sports

#### **Teams Page**
- Shows only teams for selected sport
- **Cricket:** International T20 / College Cricket sections
- **Football & Basketball:** International / Club sections
- Search functionality within sport
- Team creation with sport-specific placeholders
- Squad display for each team

#### **Schedule Page**
- Section selector adapts to sport
- **Cricket:** International T20 / College Cricket + Batch scheduling
- **Football & Basketball:** International / Club (no batch mode)
- Single match and Round-Robin for all sports
- Squad preview when teams selected

#### **All Matches Page**
- Lists all matches for selected sport
- Grouped by date
- Edit/Delete functionality
- Status management

#### **Live Matches Page**
- Real-time live matches for selected sport
- Auto-refresh every 30 seconds
- Sport-filtered results

#### **Finished Matches Page**
- Completed matches for selected sport
- Grouped by date
- Winner highlighting
- Ball-by-ball data (Cricket only)

---

## 🏗️ **Technical Architecture**

### Sport Context (`AdminSportContext.tsx`)
```typescript
export type Sport = 'Cricket' | 'Football' | 'Basketball';

interface AdminSportContextType {
  selectedSport: Sport;
  setSelectedSport: (sport: Sport) => void;
}
```

**Features:**
- Global state management for admin sport selection
- localStorage persistence
- Automatic rehydration on page load
- Type-safe sport switching

### Sport Switcher Component
- Pill-style button group
- Icons from lucide-react
- Smooth transitions
- Active state highlighting

### Database Filtering
All queries filter by `sport_id`:

```typescript
const { data: sportData } = await supabase
  .from('sports')
  .select('id')
  .eq('name', selectedSport)
  .single();

// Then use sport_id in all queries
.eq('sport_id', sportData.id)
```

---

## 📊 **Sport-Specific Structures**

### Cricket (Full Features)
**Sections:**
- International T20 (CSV dataset ready)
- College Cricket (manual entry)

**Special Features:**
- Batch scheduling (5+ matches at once)
- Squad preview with batting/bowling styles
- Ball-by-ball data in Finished matches
- Player stats

### Football (Ready for Expansion)
**Sections:**
- International (national teams)
- Club (club teams/leagues)

**Ready For:**
- CSV dataset import (structure matches Cricket)
- Player stats system
- Squad management

### Basketball (Ready for Expansion)
**Sections:**
- International (national teams)
- Club (club teams/leagues)

**Ready For:**
- CSV dataset import (structure matches Cricket)
- Player stats system
- Squad management

---

## 🔄 **Data Flow**

```
1. Admin clicks "Football" in sport switcher
   ↓
2. AdminSportContext updates selectedSport state
   ↓
3. All pages detect sport change via useEffect
   ↓
4. Each page fetches sport_id from database
   ↓
5. All queries filter by sport_id
   ↓
6. UI displays Football-only data
```

---

## 📁 **Files Created/Modified**

### New Files
- `src/contexts/AdminSportContext.tsx` - Sport state management
- `src/components/AdminSportSwitcher.tsx` - Sport switcher UI

### Modified Files
- `src/pages/admin/AdminDashboard.tsx` - Added provider and switcher
- `src/pages/admin/AdminHome.tsx` - Sport filtering
- `src/pages/admin/TeamsPage.tsx` - Sport + section filtering, adapted for all sports
- `src/pages/admin/SchedulingPage.tsx` - Sport-based section switching
- `src/pages/admin/MatchesManagementPage.tsx` - Sport filtering
- `src/pages/admin/LiveMatchesPage.tsx` - Sport filtering
- `src/pages/admin/FinishedMatchesPage.tsx` - Sport filtering
- `src/components/BatchScheduling.tsx` - Sport-aware (Cricket only)
- `src/components/ManualScheduling.tsx` - Sport parameter support

---

## 🎨 **UI/UX Design**

### Sport Switcher
```
┌─────────────────────────────────────┐
│ [🏆 Cricket] [⚽ Football] [🏀 Basketball] │
└─────────────────────────────────────┘
```

### Section Adaptation

**Cricket:**
```
International T20  |  College Cricket
```

**Football/Basketball:**
```
International  |  Club
```

### Consistent Layout
- Same page structure across all sports
- Familiar navigation
- Smooth transitions
- No jarring UX changes

---

## 🔒 **Data Isolation**

Each sport is completely isolated:

✅ Teams belong to specific sport
✅ Matches linked to sport
✅ Players can be assigned to multiple sports
✅ No cross-sport data contamination
✅ Easy to add new sports

---

## 🚀 **What Works Right Now**

### Cricket (100% Complete)
✅ International T20 section with CSV players
✅ College Cricket section with manual teams
✅ Batch scheduling (up to 10 matches)
✅ Squad preview with player stats
✅ All CRUD operations
✅ Ball-by-ball data

### Football & Basketball (Structure Ready)
✅ International and Club sections
✅ Team creation and management
✅ Single match scheduling
✅ Round-robin tournaments
✅ Live match tracking
✅ Finished match display
✅ All CRUD operations

### To Be Added Later
⏳ CSV datasets for Football/Basketball players
⏳ Sport-specific player stats
⏳ Batch scheduling for Football/Basketball (if needed)

---

## 💾 **Database Schema**

### Existing (Already Supports Multi-Sport)
```sql
teams.sport_id → references sports(id)
teams.section → 'international_t20' | 'college_cricket' | 'international' | 'club'
matches.sport_id → references sports(id)
players.sport → text field
```

### Sports Table
```sql
sports
- id (uuid)
- name (Cricket | Football | Basketball)
```

All filtering happens via `sport_id` relationships.

---

## 🎯 **Key Innovations**

1. **Context-Based Sport Management**
   - Single source of truth for selected sport
   - Automatic UI updates across all pages
   - No prop drilling

2. **Dynamic Section Adaptation**
   - Cricket: International T20 / College Cricket
   - Others: International / Club
   - Same UI, different labels

3. **Conditional Features**
   - Batch scheduling only for Cricket
   - Ball-by-ball data only for Cricket
   - Easy to enable per-sport features

4. **Reusable Components**
   - Same scheduling components work for all sports
   - Sport-aware queries
   - Consistent behavior

5. **Ready for Expansion**
   - Add new sport: Just add to database
   - Add to switcher component
   - All infrastructure ready

---

## 📖 **Usage Guide**

### For Admin Users

**Switching Sports:**
1. Click sport button at top of dashboard
2. All pages instantly update
3. Create teams/matches for that sport
4. Each sport is independent

**Creating Teams:**
1. Select sport (Cricket/Football/Basketball)
2. Go to Teams page
3. Choose section (International or Club/College)
4. Click Create Team
5. Enter details (country for international)

**Scheduling Matches:**
1. Select sport
2. Go to Schedule page
3. Choose section
4. **Cricket:** Can use batch mode for multiple matches
5. **Others:** Single or Round-Robin
6. Teams dropdown shows only teams from that sport/section

**Viewing Matches:**
1. Select sport
2. All Matches: Complete list
3. Live: Currently playing
4. Finished: Completed with winners

---

## 🎓 **Example Workflows**

### Cricket Tournament
1. Switch to Cricket
2. International T20 section
3. Teams: India, Pakistan, England already exist (from CSV)
4. Schedule → Batch mode
5. Create 5 matches: India vs Pakistan, England vs Australia, etc.
6. All scheduled instantly

### Football League
1. Switch to Football
2. International section
3. Create teams: Brazil, Argentina, Germany
4. Schedule → Single mode
5. Brazil vs Argentina, 2024-03-20, 19:00
6. Squad preview shows players

### Basketball Tournament
1. Switch to Basketball
2. Club section
3. Create teams: Lakers Academy, Warriors Club
4. Schedule → Round-Robin
5. Generates all possible matches
6. View in Live/Finished as games progress

---

## 🔧 **Maintenance & Extension**

### Adding a New Sport (e.g., Tennis)
1. Add to database: `INSERT INTO sports (name) VALUES ('Tennis')`
2. Update type: `export type Sport = 'Cricket' | 'Football' | 'Basketball' | 'Tennis';`
3. Add to switcher: `{ name: 'Tennis', icon: Trophy, color: 'yellow' }`
4. Define sections in TeamsPage
5. Done! All infrastructure reuses existing code

### Adding Sport-Specific Features
- Check `selectedSport` in component
- Conditionally render feature
- Example: `{selectedSport === 'Cricket' && <BatchScheduling />}`

### Adding CSV Import
- Create import component
- Filter by sport when importing
- Assign to correct sport_id
- Use existing player structure

---

## 🐛 **Known Limitations**

1. **Batch Scheduling** - Currently Cricket-only (by design)
2. **Ball-by-Ball Data** - Cricket-only (by design)
3. **Player Stats** - Cricket-focused (extensible to other sports)
4. **CSV Imports** - Need to build UI for Football/Basketball

---

## 📊 **Performance Notes**

- Sport switching is instant (client-side state)
- Data fetching optimized with sport_id indexes
- No redundant queries
- Automatic refetch on sport change
- localStorage prevents unnecessary default resets

---

## 🎉 **Success Metrics**

✅ 100% admin panel multi-sport support
✅ Zero breaking changes to Player/Spectator panels
✅ Cricket features fully preserved
✅ Football & Basketball ready for datasets
✅ Consistent UX across all sports
✅ Easy to maintain and extend
✅ Build passing: ✓

---

## 🔮 **Future Enhancements (Optional)**

1. Sport-specific scoring systems (runs vs goals vs points)
2. Per-sport player position types
3. Sport-specific match durations
4. Custom rules engine per sport
5. Multi-sport tournaments (mixed sports events)
6. Analytics dashboard per sport
7. CSV import UI for all sports

---

## 📝 **Summary**

The admin panel now fully supports **Cricket, Football, and Basketball** with:

- Beautiful sport switcher at the top
- Complete data isolation per sport
- Cricket retains all existing features (sections, batch scheduling)
- Football & Basketball have same structure (ready for datasets)
- All 6 admin pages filter correctly
- Player & Spectator panels unchanged
- Ready for production use

**Build Status:** ✅ **PASSING**
