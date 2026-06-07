require('dotenv').config();
const app = require('./app');

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log('\x1b[32m%s\x1b[0m', '─────────────────────────────────────────');
  console.log('\x1b[32m%s\x1b[0m', `  🚀 AI Mock Interview Backend`);
  console.log('\x1b[32m%s\x1b[0m', `  🌐 Server: http://localhost:${PORT}`);
  console.log('\x1b[32m%s\x1b[0m', `  ✅ Health: http://localhost:${PORT}/api/health`);
  console.log('\x1b[32m%s\x1b[0m', `  ⚡ Env: ${process.env.NODE_ENV || 'development'}`);
  console.log('\x1b[32m%s\x1b[0m', '─────────────────────────────────────────');
});

// Handle unhandled rejections gracefully
process.on('unhandledRejection', (err) => {
  console.error('\x1b[31m[UNHANDLED REJECTION]\x1b[0m', err.message);
  server.close(() => process.exit(1));
});

module.exports = server;
