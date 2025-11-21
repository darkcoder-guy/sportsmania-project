# SportsMania - Demo Instructions

## Quick Start Guide

### 1. Sign Up & Login

**Login Page Features:**
- Toggle between Sign In and Sign Up
- When signing up, you can choose your role:
  - **Admin**: Full access to manage teams, schedule matches, update scores
  - **Player**: View matches and schedules
  - **Spectator**: Watch live matches and view results

### 2. Admin Dashboard (Recommended to Start)

Create an admin account first to set up the system:

#### Home Tab
- View dashboard statistics
- See total matches, live matches, teams, and finished matches

#### Teams Tab
- **Quick Start**: Click "Create 8 Sample Teams" to auto-create demo teams
- Or manually create teams one by one
- Delete teams if needed
- These teams are required for scheduling matches

#### Schedule Tab
Two scheduling options:

**Manual Scheduling:**
- Select two different teams
- Choose date and time
- Enter venue (optional)
- Click "Schedule Match"

**AI Scheduling:**
- Set number of matches to generate
- Choose start date
- Set default venue (optional)
- AI will automatically pair teams randomly and space matches 2 days apart
- Click "Generate Matches with AI"

#### All Matches Tab
- View all scheduled, live, and finished matches
- **Edit any match** to:
  - Change status (scheduled → live → finished)
  - Update scores for both teams
  - Select winner
  - Delete matches
- This is your control center for managing the entire tournament

#### Live Tab
- Shows only matches with "live" status
- Auto-refreshes every 30 seconds
- Great for monitoring ongoing games

#### Finished Tab
- Shows completed matches
- Displays final scores and winners

### 3. Player Dashboard

Login as a player to:
- View upcoming matches
- See match schedules
- Check match status

### 4. Spectator Dashboard

Login as a spectator to:
- Watch live matches with real-time scores
- View upcoming match schedule
- See recent match results
- Best for fans and viewers

## Step-by-Step Demo Flow

1. **Create Admin Account**
   - Sign up with role: Admin
   - Login

2. **Set Up Teams**
   - Go to Teams tab
   - Click "Create 8 Sample Teams"
   - Wait for confirmation

3. **Schedule Matches**
   - Go to Schedule tab
   - Try AI Scheduling:
     - Number of matches: 5
     - Start date: Tomorrow
     - Venue: "Stadium A"
     - Click "Generate Matches with AI"

4. **Manage Matches**
   - Go to All Matches tab
   - Click Edit on a match
   - Change status to "live"
   - Add scores: "185/7" for team 1, "178/9" for team 2
   - Select winner
   - Save changes

5. **View Live Match**
   - Go to Live tab
   - See the match you just marked as live

6. **Complete Match**
   - Go back to All Matches
   - Edit the live match
   - Change status to "finished"
   - Save changes

7. **View Results**
   - Go to Finished tab
   - See completed match with scores and winner

8. **Test Other Roles**
   - Sign out
   - Create Player account
   - View from player perspective
   - Sign out and create Spectator account
   - View from spectator perspective

## Features Showcase

### For Admins
✅ Complete team management
✅ Flexible match scheduling (manual or AI)
✅ Real-time match status updates
✅ Score tracking and winner selection
✅ Full CRUD operations on matches
✅ Dashboard analytics

### For Players
✅ View upcoming matches
✅ Track personal schedule
✅ Monitor match status

### For Spectators
✅ Live match viewing
✅ Auto-refreshing scores
✅ Match history
✅ Upcoming fixtures

## Technical Features

- **Role-Based Access Control**: Different dashboards based on user role
- **Real-time Updates**: Live matches refresh automatically
- **Secure Authentication**: Supabase email/password auth
- **Database Integration**: All data persisted in Supabase
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Modern UI**: Clean, professional interface with dark theme

## Tips

- Always create teams before scheduling matches
- Use "Quick Create 8 Teams" for fast setup
- Try AI scheduling for automatic match generation
- Edit matches in "All Matches" tab to update scores and status
- Spectator view is best for end-users watching tournaments
- Admin has full control over the entire system

Enjoy using SportsMania! 🏆
