function paginate(page = 1, limit = 20, maxLimit = 100) {
  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(maxLimit, Math.max(1, parseInt(limit)));
  const offset = (pageNum - 1) * limitNum;
  return { offset, limitNum, pageNum };
}

function buildPaginationMeta(total, page, limit) {
  const totalPages = Math.ceil(total / limit);
  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

module.exports = { paginate, buildPaginationMeta };
