module.exports = {
  MONGO_URI: process.env.MONGO_URI || 'mongodb://localhost:27017/agebridge',
  JWT_SECRET: process.env.JWT_SECRET || 'agebridge_jwt_super_secure_secret_key_127003295',
  PORT: process.env.PORT || 3000
};
