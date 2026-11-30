// Must be imported before any application module that loads src/config/env.js.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL ||= 'postgresql://postgres:postgres@localhost:5432/notq_test?schema=public';
process.env.DIRECT_URL ||= 'postgresql://postgres:postgres@localhost:5432/notq_test?schema=public';
process.env.JWT_SECRET ||= 'test-jwt-secret-key-for-unit-tests';
process.env.JWT_EXPIRES_IN ||= '1h';
process.env.CORS_ORIGIN ||= '';
