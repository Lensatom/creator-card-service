const validator = require('@app-core/validator');
const { throwAppError } = require('@app-core/errors');
const CreatorCard = require('@app/repository/creator-card');

const spec = `root {
  slug string<trim|minLength:1>
  creator_reference string<trim|length:20>
}`;

const parsedSpec = validator.parse(spec);

/**
 * Deletes a Creator Card by its slug, checking permission reference.
 *
 * @param {Object} serviceData - The deletion request data
 * @param {String} serviceData.slug - The slug of the card to delete
 * @param {String} serviceData.creator_reference - 20-character reference validating deletion permission
 * @param {Object} [options] - Optional configurations passed to query options
 * @returns {Promise<Object>} The deleted Creator Card document representation
 */
async function deleteCard(serviceData, options = {}) {
  const validatedData = validator.validate(serviceData, parsedSpec);

  const card = await CreatorCard.findOne({ query: { slug: validatedData.slug } }, options);

  if (!card) {
    throwAppError('Creator card not found', 'NF01');
  }
  if (card.creator_reference !== validatedData.creator_reference) {
    throwAppError('Permission denied to delete this creator card', 'PERMISSION_ERROR');
  }

  const deletionTime = Date.now();

  await CreatorCard.deleteOne({ query: { slug: validatedData.slug } }, options);

  return {
    ...card,
    deleted: deletionTime,
  };
}

module.exports = deleteCard;
