# Multi-Sport Implementation Guide

## ✅ Completed

### Database Schema
- Created `sports` table with Cricket, Football, Basketball
- Added `sport_id` to teams table
- Added `sport` field to players table
- Added `sport_id`, `start_time`, `end_time` to matches table
- Created `team_follows` table for spectator follows
- Added `match_id` to notifications table
- Created PostgreSQL functions:
  - `check_match_clash()` - Detects overlapping matches across all sports
  - `suggest_next_available_slot()` - Suggests free time slots

### Utility Libraries
- `src/lib/clashDetection.ts` - Clash detection utilities
- `src/components/NotificationToast.tsx` - Toast notification component

## 🚧 To Be Implemented

### 1. Admin Panel Enhancements

#### Dashboard (`src/pages/admin/AdminHome.tsx`)
**Add:**
- Total Players count
- Sport-wise breakdown (Cricket/Football/Basketball stats)
- Clash Alerts section showing:
  ```typescript
  interface ClashAlert {
    player_name: string;
    conflicting_matches: {
      match1: { sport, teams, time };
      match2: { sport, teams, time };
    }
  }
  ```
- Upcoming 5 matches across all sports

#### Sport-Specific Sections
**Create new files:**
- `src/pages/admin/CricketSection.tsx`
- `src/pages/admin/FootballSection.tsx`
- `src/pages/admin/BasketballSection.tsx`

Each should have tabs:
1. **Teams Tab**
   - List teams for that sport
   - Create/Edit/Delete teams
   - View squad and team schedule

2. **Players Tab**
   - List players for that sport
   - Search/Filter players
   - Assign to teams
   - CSV Import button

3. **Fixtures Tab**
   - List matches (upcoming, live, finished)
   - Filter by status

#### Scheduling with Clash Detection
**Update `src/pages/admin/SchedulingPage.tsx`:**

```typescript
// Add these fields to match creation form
const [sport, setSport] = useState('');
const [startTime, setStartTime] = useState('');
const [endTime, setEndTime] = useState('');
const [clashes, setClashes] = useState<ClashInfo[]>([]);
const [suggestedSlot, setSuggestedSlot] = useState<TimeSlot | null>(null);

// Before saving match
const validateMatch = async () => {
  const playerIds = await getPlayersFromTeams(team1Id, team2Id);
  const detectedClashes = await checkMatchClash(playerIds, startTime, endTime);

  if (detectedClashes.length > 0) {
    setClashes(detectedClashes);
    const slot = await suggestNextAvailableSlot(playerIds, startTime);
    setSuggestedSlot(slot);

    // Show modal with:
    // - List of clashes
    // - Suggested time slot
    // - Options: Cancel, Use Suggested Time, Force Create
    return false;
  }

  return true;
};
```

#### CSV Import
**Create `src/components/CSVImport.tsx`:**
- Upload CSV for Cricket/Football/Basketball
- Parse and validate
- Create players and assign to teams
- Show success/error feedback

### 2. Player Panel Updates

#### Home Page
**Update `src/pages/player/PlayerHome.tsx`:**
- Show all sports they play
- Today's matches across all sports
- Clash warning banner if any matches overlap

#### My Profile
**Update `src/pages/player/MyProfilePage.tsx`:**
- Link separate player accounts for each sport
- Show stats for each sport separately

#### My Schedule
**Update `src/pages/player/MySchedulePage.tsx`:**
- Show matches from all sports
- Highlight clashes with red badge
- Group by sport option

### 3. Spectator Panel Updates

#### Home
**Update `src/pages/spectator/SpectatorHome.tsx`:**
- Show stats for all sports
- Live matches from all sports

#### Fixtures
**Update `src/pages/spectator/FixturesPage.tsx`:**
- Add sport filter dropdown
- Follow/Unfollow team button

#### Teams Directory
**Update `src/pages/spectator/TeamsDirectoryPage.tsx`:**
- Group teams by sport
- Show follow status
- Follow/Unfollow functionality

### 4. Notification System

**Create `src/hooks/useNotifications.ts`:**
```typescript
export function useNotifications(userId: string) {
  const [toasts, setToasts] = useState<Notification[]>([]);

  useEffect(() => {
    // On login, fetch unread notifications
    fetchUnreadNotifications();

    // Set up real-time subscription
    const subscription = supabase
      .channel('notifications')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`
      }, (payload) => {
        // Show toast
        setToasts(prev => [...prev, payload.new]);
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [userId]);

  return { toasts, dismissToast };
}
```

**Update all dashboard files to use:**
```typescript
const { toasts, dismissToast } = useNotifications(user.id);

return (
  <>
    <NotificationToast notifications={toasts} onDismiss={dismissToast} />
    {/* Rest of component */}
  </>
);
```

### 5. Notification Creation

**When admin creates/updates/cancels match:**
```typescript
async function createMatchNotifications(match, action: 'created' | 'updated' | 'cancelled') {
  // Get all players from both teams
  const players = await getPlayersFromTeams(match.team1_id, match.team2_id);

  // Get all spectators following either team
  const followers = await supabase
    .from('team_follows')
    .select('user_id')
    .or(`team_id.eq.${match.team1_id},team_id.eq.${match.team2_id}`);

  const recipients = [...players, ...followers.map(f => f.user_id)];

  // Create notifications
  const notifications = recipients.map(userId => ({
    user_id: userId,
    match_id: match.id,
    title: `Match ${action}`,
    message: `${match.team1.name} vs ${match.team2.name} at ${match.start_time}`,
    type: action === 'cancelled' ? 'alert' : 'update'
  }));

  await supabase.from('notifications').insert(notifications);
}
```

## Implementation Priority

1. ✅ Database migration (DONE)
2. ✅ Clash detection functions (DONE)
3. Admin scheduling with clash detection
4. Sport-specific admin sections
5. CSV import for each sport
6. Multi-sport player panel
7. Multi-sport spectator panel
8. Follow team feature
9. Notification toasts
10. Testing and refinement

## Key Business Logic

### Clash Detection Algorithm
```
1. When creating/editing match:
   - Get all players from both teams
   - Query all matches where these players participate
   - Check if time ranges overlap: (start1, end1) OVERLAPS (start2, end2)
   - If clash detected:
     a. Show which player(s)
     b. Show conflicting match details
     c. Suggest next available slot (increment by 1 hour until free)

2. Admin options:
   - Cancel and reschedule
   - Use suggested time
   - Force create (not recommended)
```

### Time Overlap Check
```sql
(m.start_time, m.end_time) OVERLAPS (p_start_time, p_end_time)
```

## Testing Checklist

- [ ] Create cricket match - no clash
- [ ] Create overlapping cricket match - detect clash
- [ ] Create football match overlapping with cricket - detect cross-sport clash
- [ ] Use suggested time slot - should work
- [ ] Update match time - send notifications
- [ ] Cancel match - send notifications
- [ ] Player sees clash warning on dashboard
- [ ] Spectator follows team
- [ ] Spectator receives notification for followed team
- [ ] CSV import creates players correctly
- [ ] Multi-sport stats display correctly
