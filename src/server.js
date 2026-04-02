const app = require('./app');
const connectDB = require('./config/database');
const config = require('./config/index');

const startServer = async () => {
  await connectDB();
  
  app.listen(config.port, () => {
    console.log(`Server running on port ${config.port} in ${config.nodeEnv} mode`);
  });
};

startServer();
