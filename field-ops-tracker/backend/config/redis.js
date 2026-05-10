const { createClient } = require('redis');
const logger = require('../src/utils/logger');

let redisClient;

async function connectRedis() {
  redisClient = createClient({ url: process.env.REDIS_URL || 'redis://localhost:6379' });

  redisClient.on('error', (err) => logger.error('Redis client error:', err));
  redisClient.on('connect', () => logger.info('Redis connected'));

  await redisClient.connect();
  return redisClient;
}

function getRedisClient() {
  if (!redisClient) throw new Error('Redis client not initialized');
  return redisClient;
}

async function setCache(key, value, ttlSeconds = 300) {
  const client = getRedisClient();
  await client.setEx(key, ttlSeconds, JSON.stringify(value));
}

async function getCache(key) {
  const client = getRedisClient();
  const data = await client.get(key);
  return data ? JSON.parse(data) : null;
}

async function deleteCache(key) {
  const client = getRedisClient();
  await client.del(key);
}

module.exports = { connectRedis, getRedisClient, setCache, getCache, deleteCache };
