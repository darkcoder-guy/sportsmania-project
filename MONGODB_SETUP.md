# 🍃 MongoDB Integration Setup Guide

## Overview
This project now supports BOTH Supabase and MongoDB databases:
- **Supabase**: All existing features (Live Matches, Finished Matches, Player Management, etc.)
- **MongoDB**: New Teams & Round-Robin Scheduling modules

## Prerequisites

### 1. Install MongoDB
You need MongoDB running locally or use MongoDB Atlas (cloud).

#### Option A: Local MongoDB (Recommended for Demo)
```bash
# macOS
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community

# Ubuntu/Debian
sudo apt-get install mongodb
sudo systemctl start mongodb

# Windows
# Download from: https://www.mongodb.com/try/download/community
# Install and start MongoDB service
```

#### Option B: MongoDB Atlas (Cloud - Free)
1. Go to https://www.mongodb.com/cloud/atlas
2. Create free account
3. Create a free cluster
4. Get connection string (looks like: `mongodb+srv://username:password@cluster.mongodb.net/sportsmania`)
5. Update `.env` file with your connection string

### 2. Verify MongoDB is Running
```bash
# Check if MongoDB is running
mongosh --eval "db.version()"
# Should show MongoDB version like: 7.0.x
```

## Quick Start

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Configure Environment Variables
Your `.env` file already has:
```
MONGODB_URI=mongodb://localhost:27017/sportsmania
VITE_API_URL=http://localhost:3001
```

If using MongoDB Atlas, update to:
```
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/sportsmania
```

### Step 3: Start the Backend Server
Open a **NEW TERMINAL** and run:
```bash
npm run server
```

You should see:
```
✅ MongoDB Connected
🚀 Server running on http://localhost:3001
```

### Step 4: Start the Frontend
In your **MAIN TERMINAL**, run:
```bash
npm run dev
```

The app will start at: http://localhost:5173

## How to Use MongoDB Features

### Access MongoDB Features in Admin Dashboard

1. **Login as Admin**
   - Email: admin@example.com (or your admin account)

2. **Navigate to MongoDB Tabs**
   - Click "🍃 MongoDB Teams" tab
   - Click "🍃 MongoDB Schedule" tab

### Create Teams (MongoDB)

1. Go to **🍃 MongoDB Teams** tab
2. Click **"Create Team"** button
3. Fill in:
   - Team Name (e.g., "Mumbai Warriors")
   - Level: College Cricket or International T20
   - Add Players (optional):
     - Player Name
     - Role: Batsman, Bowler, All-Rounder, or Wicket-Keeper
     - Click "Add" for each player
4. Click **"Create Team"**

### Generate Round-Robin Schedule (MongoDB)

1. Go to **🍃 MongoDB Schedule** tab
2. Select Level: International T20 or College Cricket
3. **Select Teams**:
   - Click on teams to select (blue border = selected)
   - Or click "Select All"
4. Click **"Generate Round-Robin Schedule"**
5. View generated matches below!

## API Endpoints

Your backend server provides these APIs:

### Teams
- `GET /api/teams?sport=Cricket&level=college_cricket` - Get all teams
- `POST /api/teams` - Create new team
- `GET /api/teams/:id` - Get single team
- `PUT /api/teams/:id` - Update team
- `DELETE /api/teams/:id` - Delete team

### Scheduling
- `POST /api/schedule/round-robin` - Generate round-robin matches
  ```json
  {
    "teamIds": ["id1", "id2", "id3"],
    "level": "college_cricket",
    "startDate": "2025-01-01"
  }
  ```
- `GET /api/schedule/matches?sport=Cricket&level=college_cricket` - Get matches
- `DELETE /api/schedule/matches/:id` - Delete match

### Health Check
- `GET /api/health` - Check server status

## Testing the Setup

### 1. Check Backend
```bash
curl http://localhost:3001/api/health
```

Should return:
```json
{
  "success": true,
  "message": "Server is running",
  "mongodb": "connected"
}
```

### 2. Create a Test Team
```bash
curl -X POST http://localhost:3001/api/teams \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Team",
    "level": "college_cricket",
    "sport": "Cricket",
    "players": [
      {"name": "Player 1", "role": "Batsman"},
      {"name": "Player 2", "role": "Bowler"}
    ]
  }'
```

### 3. Get All Teams
```bash
curl http://localhost:3001/api/teams?sport=Cricket&level=college_cricket
```

## Troubleshooting

### MongoDB Connection Error
```
❌ MongoDB Connection Error
```

**Solutions:**
1. Make sure MongoDB is running: `brew services start mongodb-community` (macOS)
2. Check connection string in `.env`
3. For Atlas: Make sure your IP is whitelisted

### Port 3001 Already in Use
```
Error: listen EADDRINUSE: address already in use :::3001
```

**Solution:**
```bash
# Find process using port 3001
lsof -ti:3001

# Kill the process
kill -9 <PID>

# Or use different port in .env
PORT=3002
VITE_API_URL=http://localhost:3002
```

### Frontend Cannot Connect to Backend
**Solution:**
- Make sure backend is running: `npm run server`
- Check VITE_API_URL in `.env` matches server port
- Restart frontend after changing `.env`

### MongoDB Not Installed
```
mongosh: command not found
```

**Solution:**
Install MongoDB using instructions above or use MongoDB Atlas cloud version.

## Project Structure

```
project/
├── server/                     # MongoDB Backend
│   ├── models/
│   │   ├── Team.js            # Team schema
│   │   └── Match.js           # Match schema
│   ├── routes/
│   │   ├── teams.js           # Team APIs
│   │   └── schedule.js        # Scheduling APIs
│   └── server.js              # Express server
│
├── src/
│   └── pages/admin/
│       ├── MongoTeamsPage.tsx      # MongoDB Teams UI
│       └── MongoSchedulingPage.tsx # MongoDB Scheduling UI
│
└── .env                       # Environment variables
```

## Data Separation

**Important:** MongoDB and Supabase data are completely separate:

- **Supabase Teams** → Managed in "Teams (Supabase)" tab
- **MongoDB Teams** → Managed in "🍃 MongoDB Teams" tab
- **Supabase Matches** → Created via "Schedule (Supabase)" tab
- **MongoDB Matches** → Created via "🍃 MongoDB Schedule" tab

They don't interfere with each other!

## For Tomorrow's Demo

### Quick Demo Steps:

1. **Start Backend:**
   ```bash
   npm run server
   ```
   Wait for: `✅ MongoDB Connected`

2. **Start Frontend:**
   ```bash
   npm run dev
   ```

3. **Login as Admin**

4. **Show MongoDB Teams:**
   - Click "🍃 MongoDB Teams"
   - Create 2-3 teams with players
   - Show team list

5. **Show MongoDB Scheduling:**
   - Click "🍃 MongoDB Schedule"
   - Select all teams
   - Click "Generate Round-Robin Schedule"
   - Show generated matches!

6. **Show Supabase Features Still Work:**
   - Click other tabs to show existing features work

## Support

If you encounter any issues:
1. Check both terminals for error messages
2. Verify MongoDB is running
3. Check `.env` configuration
4. Restart both backend and frontend

Good luck with your demo! 🚀
