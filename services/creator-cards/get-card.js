/* eslint-disable camelcase */
const validator = require('@app-core/validator');
const { throwAppError } = require('@app-core/errors');
const CreatorCard = require('@app/repository/creator-card');

const spec = `root {
  slug string<trim|minLength:1>
  access_code? string
}`;

const parsedSpec = validator.parse(spec);

async function getCard(serviceData, options = {}) {
  const validatedData = validator.validate(serviceData, parsedSpec);

  const card = await CreatorCard.findOne({ query: { slug: validatedData.slug } }, options);

  if (!card) {
    throwAppError('Creator card not found', 'NF01');
  }
  if (card.status === 'draft') {
    throwAppError('Creator card not found', 'NF02');
  }

  if (card.access_type === 'private') {
    if (!validatedData.access_code) {
      throwAppError('This card is private. An access code is required', 'AC03');
    }

    if (card.access_code !== validatedData.access_code) {
      throwAppError('Invalid access code', 'AC04');
    }
  }

  return card;
}

module.exports = getCard;
