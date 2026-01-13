// test-prisma.js
require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

console.log('Testing Prisma connection...');
console.log('DATABASE_URL:', process.env.DATABASE_URL ? 'Set' : 'Not set');

async function main() {
  try {
    console.log('Connecting to database...');
    const users = await prisma.user.findMany({ take: 1 });
    console.log('✓ Successfully connected to database');
    console.log(`Found ${users.length} users (sample)`);
  } catch (error) {
    console.error('✗ Failed to connect:', error.message);
    console.error(error);
  } finally {
    await prisma.$disconnect();
    console.log('Disconnected from database');
  }
}

main();
