const app = require('./app');
const connectDB = require('./database/connect');
const { PORT } = require('./config/env');

const start = async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`CloudOps API running on port ${PORT}`);
  });
};

start();
