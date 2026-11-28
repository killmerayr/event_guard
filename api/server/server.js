const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const bodyParser = require('body-parser');
require('dotenv').config();

const authRouter = require('./routes/auth');
const referencesRouter = require('./routes/references');
const mainRouter = require('./routes/main');
const camerasRouter = require('./routes/cameras');
const windyRouter = require('./routes/windy');
const enhancedErrorHandler = require('./middleware/enhancedErrorHandler');
const csrfProtection = require('./middleware/csrfProtection');
const swaggerUi = require('swagger-ui-express');
const openapiDocument = require('./openapi');

const app = express();
const PORT = process.env.PORT || 3000;

// CORS - настраиваем так, чтобы браузер не блокировал запросы
const corsOptions = {
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions)); // Исправляет ошибку preflight CORS

// Парсеры
app.use(cookieParser());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(csrfProtection);

// API documentation
app.get('/api-docs.json', (req, res) => res.json(openapiDocument));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapiDocument, {
  customSiteTitle: 'Event Guard API documentation'
}));

// Роуты
app.use('/api/v1/auth', authRouter);
app.use('/api/v1', referencesRouter);
app.use('/api/v1', mainRouter);
app.use('/api/v1', camerasRouter);
app.use('/api/v1/windy', windyRouter);

// Error handler
app.use(enhancedErrorHandler);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}

module.exports = app;