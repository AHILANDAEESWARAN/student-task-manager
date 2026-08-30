const dns = require('dns');
const mongoose = require('mongoose');

// Set reliable DNS resolvers (Google DNS & Cloudflare) for MongoDB SRV queries
// to prevent ECONNREFUSED on systems where local DNS (e.g. 127.0.0.1) rejects SRV records
try {
  const current = dns.getServers();
  if (!current || current.length === 0 || current.includes('127.0.0.1')) {
    dns.setServers(['8.8.8.8', '1.1.1.1', ...(current || []).filter((s) => s !== '127.0.0.1')]);
  }
} catch (e) {
  // Fallback gracefully if custom server assignment is restricted
}

/**
 * Connect to MongoDB database using Mongoose
 */
const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri || uri.includes('<username>') || uri.includes('<password>') || uri.includes('cluster0.abcde.mongodb.net')) {
    console.warn('\n================================================================');
    console.warn('⚠️  MONGODB_URI is not yet configured with your MongoDB Atlas credentials!');
    console.warn('   Please open backend/.env and replace MONGODB_URI with your Atlas connection string.');
    console.warn('   Example: MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/student_task_manager');
    console.warn('================================================================\n');
    return;
  }

  try {
    const conn = await mongoose.connect(uri);
    console.log(`✅ MongoDB Connected: ${conn.connection.host} (Database: ${conn.connection.name})`);
  } catch (error) {
    console.error(`\n❌ MongoDB Connection Error: ${error.message}`);
    console.error('👉 Check that your IP address is whitelisted (0.0.0.0/0) in MongoDB Atlas Network Access.');
    console.error('👉 Verify your database username and password in backend/.env.\n');
  }
};

module.exports = connectDB;
