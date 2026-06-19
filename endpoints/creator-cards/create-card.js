const { createHandler } = require('@app-core/server');
const { appLogger } = require('@app-core/logger');
const createCardService = require('@app/services/creator-cards/create-card');

function mapCardResponse(card) {
  if (!card) return null;
  const { _id, __v, deleted, ...rest } = card;

  const mapped = {
    id: _id,
    ...rest,
    deleted: deleted === 0 || !deleted ? null : deleted,
  };

  if (mapped.links) {
    mapped.links = mapped.links.map((l) => {
      const doc = l._doc || l;
      const { _id: subId, ...lRest } = doc;
      return lRest;
    });
  }

  if (mapped.service_rates?.rates) {
    mapped.service_rates = {
      ...mapped.service_rates,
      rates: mapped.service_rates.rates.map((r) => {
        const doc = r._doc || r;
        const { _id: subId, ...rRest } = doc;
        return rRest;
      }),
    };
  }

  return mapped;
}

module.exports = createHandler({
  path: '/creator-cards',
  method: 'post',
  middlewares: [],
  async onResponseEnd(rc, rs) {
    appLogger.info({ requestContext: rc, response: rs }, 'create-creator-card-request-completed');
  },
  async handler(rc, helpers) {
    const payload = rc.body;

    const response = await createCardService(payload);
    return {
      status: helpers.http_statuses.HTTP_200_OK,
      message: 'Creator Card Created Successfully.',
      data: mapCardResponse(response),
    };
  },
});
