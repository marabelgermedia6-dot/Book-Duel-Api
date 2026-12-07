const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const routes = require('./routes');
const notFound = require('./middlewares/notFound');
const errorHandler = require('./middlewares/error-handler');
const env = require('./config/env');

const app = express();

// (1) Trust proxy (Render/load balancer sets X-Forwarded-For)
app.set('trust proxy', 1);

// (2) morgan logging - skipped when NODE_ENV is test
if (env.nodeEnv !== 'test') {
  const morgan = require('morgan');
  app.use(morgan('combined'));
}

// (3) helmet
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// (4) CORS allow-list
app.use(
  cors({
    origin: (origin, done) => done(null, !origin || env.corsOrigins.includes(origin)),
  })
);

// (5) body parser
app.use(express.json());

// (6) Routes
app.use('/api/v1', routes);

// (7) Uploads
app.use('/uploads', express.static('uploads'));

// (8) Not found
app.use(notFound);

// (9) Error handler last
app.use(errorHandler);

module.exports = app;
