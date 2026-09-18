const validator = require('@app-core/validator');
const { throwAppError, ERROR_CODE } = require('@app-core/errors');
const CreatorCard = require('@app/repository/creator-card');

const spec = `root {
  title string<trim|lengthbetween:3,100>
  description? string<trim|maxlength:500>
  slug? string<trim|lengthbetween:5,50>
  creator_reference string<trim|length:20>
  links[]? {
    title string<trim|lengthbetween:1,100>
    url string<trim|maxlength:200>
  }
  service_rates? {
    currency string(NGN|USD|GBP|GHS)
    rates[] {
      name string<trim|lengthbetween:3,100>
      description? string<trim|maxlength:250>
      amount number<min:1>
    }
  }
  status string(draft|published)
  access_type? string(public|private)
  access_code? string
}`;

const parsedSpec = validator.parse(spec);

/**
 * Creates a new Creator Card, handling field validation, access codes, and slug auto-generation.
 *
 * @param {Object} serviceData - The raw payload data for the card
 * @param {String} serviceData.title - The title of the card
 * @param {String} [serviceData.description] - Optional description of the card
 * @param {String} [serviceData.slug] - Optional unique slug
 * @param {String} serviceData.creator_reference - 20-character reference identifying the creator
 * @param {Array<{title: String, url: String}>} [serviceData.links] - Optional links showcase
 * @param {Object} [serviceData.service_rates] - Optional rates configuration
 * @param {String} serviceData.status - draft or published status
 * @param {String} [serviceData.access_type] - public or private access control
 * @param {String} [serviceData.access_code] - 6-character access code for private cards
 * @param {Object} [options] - Optional configurations passed to query options
 * @returns {Promise<Object>} The created Creator Card document object
 */
async function createCard(serviceData, options = {}) {
  const validatedData = validator.validate(serviceData, parsedSpec);

  if (validatedData.links) {
    for (let i = 0; i < validatedData.links.length; i++) {
      const link = validatedData.links[i];
      if (!link.url.startsWith('http://') && !link.url.startsWith('https://')) {
        throwAppError('Link URLs must start with http:// or https://', ERROR_CODE.INVLDDATA);
      }
    }
  }

  if (validatedData.service_rates?.rates) {
    for (let i = 0; i < validatedData.service_rates.rates.length; i++) {
      const rate = validatedData.service_rates.rates[i];
      if (!Number.isInteger(rate.amount) || rate.amount <= 0) {
        throwAppError('Rate amounts must be positive integers', ERROR_CODE.INVLDDATA);
      }
    }
  }

  const accessType = validatedData.access_type || 'public';
  if (accessType === 'private') {
    if (!validatedData.access_code) {
      throwAppError('access_code is required when access_type is private', 'AC01');
    }
    const isAlphanumeric6 = /^[a-zA-Z0-9]{6}$/.test(validatedData.access_code);
    if (!isAlphanumeric6) {
      throwAppError('access_code must be exactly 6 alphanumeric characters', ERROR_CODE.INVLDDATA);
    }
  } else if (validatedData.access_code !== undefined && validatedData.access_code !== null) {
    throwAppError('access_code can only be set on private cards', 'AC05');
  }

  const { slug } = validatedData;
  if (slug) {
    if (slug.length < 5 || slug.length > 50) {
      throwAppError('Slug must be between 5 and 50 characters', ERROR_CODE.INVLDDATA);
    }
    const allowed = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_';
    for (let i = 0; i < slug.length; i++) {
      if (!allowed.includes(slug[i])) {
        throwAppError(
          'Slug must contain only letters, numbers, hyphens, and underscores',
          ERROR_CODE.INVLDDATA
        );
      }
    }

    const existingCard = await CreatorCard.findOne({ query: { slug } });
    if (existingCard) {
      throwAppError('Slug is already taken', 'SL02');
    }
  } else {
    let baseSlug = '';
    const allowed = 'abcdefghijklmnopqrstuvwxyz0123456789-_';
    for (let i = 0; i < validatedData.title.length; i++) {
      const char = validatedData.title[i].toLowerCase();
      if (char === ' ' || char === '\t' || char === '\n' || char === '\r') {
        baseSlug += '-';
      } else if (allowed.includes(char)) {
        baseSlug += char;
      }
    }

    if (baseSlug.length > 43) {
      baseSlug = baseSlug.substring(0, 43);
    }

    const isTooShort = baseSlug.length < 5;
    const exists = await CreatorCard.findOne({ query: { slug: baseSlug } });

    if (isTooShort || exists) {
      const prefix = baseSlug;
      const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';

      const getUniqueSuffixSlug = async () => {
        let suffix = '';
        for (let j = 0; j < 6; j++) {
          suffix += chars[Math.floor(Math.random() * chars.length)];
        }
        const candidate = `${prefix}-${suffix}`;
        const conflict = await CreatorCard.findOne({ query: { slug: candidate } });
        if (!conflict) {
          return candidate;
        }
        return getUniqueSuffixSlug();
      };

      baseSlug = await getUniqueSuffixSlug();
    }
    validatedData.slug = baseSlug;
  }

  validatedData.access_type = accessType;
  validatedData.access_code = validatedData.access_code || null;

  const response = await CreatorCard.create(validatedData, options);

  return response;
}

module.exports = createCard;
