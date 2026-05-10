const { BlobServiceClient } = require('@azure/storage-blob');
const { v4: uuidv4 } = require('uuid');
const logger = require('../src/utils/logger');

const CONTAINER_NAME = process.env.AZURE_CONTAINER_NAME || 'field-ops-media';

function getBlobServiceClient() {
  const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;
  if (!connectionString) throw new Error('AZURE_STORAGE_CONNECTION_STRING is not set');
  return BlobServiceClient.fromConnectionString(connectionString);
}

async function uploadToBlob(fileBuffer, originalName, mimeType) {
  const blobServiceClient = getBlobServiceClient();
  const containerClient = blobServiceClient.getContainerClient(CONTAINER_NAME);
  await containerClient.createIfNotExists({ access: 'blob' });

  const extension = originalName.split('.').pop();
  const blobName = `${uuidv4()}.${extension}`;

  const blockBlobClient = containerClient.getBlockBlobClient(blobName);
  await blockBlobClient.uploadData(fileBuffer, {
    blobHTTPHeaders: { blobContentType: mimeType },
  });

  logger.info(`Uploaded blob: ${blobName}`);
  return {
    blobName,
    url: blockBlobClient.url,
  };
}

async function deleteBlob(blobName) {
  const blobServiceClient = getBlobServiceClient();
  const containerClient = blobServiceClient.getContainerClient(CONTAINER_NAME);
  const blockBlobClient = containerClient.getBlockBlobClient(blobName);
  await blockBlobClient.deleteIfExists();
  logger.info(`Deleted blob: ${blobName}`);
}

module.exports = { uploadToBlob, deleteBlob };
