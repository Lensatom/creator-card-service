const { createHandler } = require('@app-core/server');
const { appLogger } = require('@app-core/logger');
const getCardService = require('@app/services/creator-cards/get-card');

function mapRetrievalResponse(card) {
  if (!card) return null;
  const { _id, access_code: accessCode, __v, deleted, ...rest } = card;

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
  path: '/creator-cards/:slug',
  method: 'get',
  middlewares: [],
  async onResponseEnd(rc, rs) {
    appLogger.info({ requestContext: rc, response: rs }, 'get-creator-card-request-completed');
  },
  async handler(rc, helpers) {
    const { slug } = rc.params;
    const { access_code: accessCode } = rc.query;

    const response = await getCardService({ slug, access_code: accessCode });
    return {
      status: helpers.http_statuses.HTTP_200_OK,
      message: 'Creator Card Retrieved Successfully.',
      data: mapRetrievalResponse(response),
    };
  },
});
