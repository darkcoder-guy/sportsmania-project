const mongoose = require('mongoose');
const Team = require('./models/Team');
const Match = require('./models/Match');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/sportsmania';

const demoTeams = [
  {
    name: 'Mumbai Warriors',
    level: 'college_cricket',
    sport: 'Cricket',
    players: [
      { name: 'Rohit Sharma', role: 'Batsman' },
      { name: 'Jasprit Bumrah', role: 'Bowler' },
      { name: 'Hardik Pandya', role: 'All-Rounder' },
      { name: 'Ishan Kishan', role: 'Wicket-Keeper' }
    ]
  },
  {
    name: 'Chennai Super Kings',
    level: 'college_cricket',
    sport: 'Cricket',
    players: [
      { name: 'MS Dhoni', role: 'Wicket-Keeper' },
      { name: 'Ravindra Jadeja', role: 'All-Rounder' },
      { name: 'Deepak Chahar', role: 'Bowler' },
      { name: 'Ruturaj Gaikwad', role: 'Batsman' }
    ]
  },
  {
    name: 'Delhi Capitals',
    level: 'college_cricket',
    sport: 'Cricket',
    players: [
      { name: 'Rishabh Pant', role: 'Wicket-Keeper' },
      { name: 'Prithvi Shaw', role: 'Batsman' },
      { name: 'Axar Patel', role: 'All-Rounder' },
      { name: 'Kagiso Rabada', role: 'Bowler' }
    ]
  },
  {
    name: 'Royal Challengers',
    level: 'college_cricket',
    sport: 'Cricket',
    players: [
      { name: 'Virat Kohli', role: 'Batsman' },
      { name: 'AB de Villiers', role: 'Batsman' },
      { name: 'Yuzvendra Chahal', role: 'Bowler' },
      { name: 'Glenn Maxwell', role: 'All-Rounder' }
    ]
  }
];

async function seedData() {
  try {
    console.log('🌱 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    console.log('��️  Clearing existing demo data...');
    await Team.deleteMany({});
    await Match.deleteMany({});

    console.log('📝 Creating demo teams...');
    const createdTeams = await Team.insertMany(demoTeams);
    console.log(`✅ Created ${createdTeams.length} teams`);

    createdTeams.forEach(team => {
      console.log(`   - ${team.name} (${team.players.length} players)`);
    });

    console.log('');
    console.log('🎉 Demo data seeded successfully!');
    console.log('');
    console.log('Now you can:');
    console.log('  1. npm run server     (start backend)');
    console.log('  2. npm run dev        (start frontend)');
    console.log('  3. Login as admin');
    console.log('  4. Go to "🍃 MongoDB Teams" tab to see teams');
    console.log('  5. Go to "🍃 MongoDB Schedule" tab to generate matches');
    console.log('');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding data:', error);
    process.exit(1);
  }
}

seedData();
