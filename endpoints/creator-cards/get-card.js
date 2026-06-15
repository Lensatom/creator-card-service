const { createHandler } = require('@app-core/server');
const { appLogger } = require('@app-core/logger');
// const createCardService = require('@app/services/creator-cards/create-card');

module.exports = createHandler({
  path: '/creator-cards/{slug}',
  method: 'get',
  middlewares: [],
  async onResponseEnd(rc, rs) {
    appLogger.info({ requestContext: rc, response: rs }, 'get-creator-card-request-completed');
  },
  async handler(rc, helpers) {
    const { slug } = rc.params;

    // const response = await createCardService(slug);
    return {
      status: helpers.http_statuses.HTTP_200_OK,
      data: {},
    };
  },
});
