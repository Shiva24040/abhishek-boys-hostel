const fs = require('fs');
const path = require('path');

const dbUrl = process.env.DATABASE_URL || '';
const schemaPath = path.resolve(__dirname, '..', 'prisma', 'schema.prisma');
const pgSchemaPath = path.resolve(__dirname, '..', 'prisma', 'schema.postgresql.prisma');

if ((dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://')) && fs.existsSync(pgSchemaPath)) {
  const pgContent = fs.readFileSync(pgSchemaPath, 'utf8');
  fs.writeFileSync(schemaPath, pgContent, 'utf8');
  console.log('Configured Prisma schema for PostgreSQL (Supabase).');
} else {
  console.log('Keeping Prisma schema for SQLite.');
}
