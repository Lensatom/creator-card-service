const validator = require('@app-core/validator');
const { throwAppError } = require('@app-core/errors');
const CreatorCard = require('@app/repository/creator-card');

const spec = `root {
  slug string<trim|minLength:1>
  creator_reference string<trim|length:20>
}`;

const parsedSpec = validator.parse(spec);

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
