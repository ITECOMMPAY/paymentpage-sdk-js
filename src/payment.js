const signer = require('./signer');

function removeSemicolons(value) {
  if (typeof value === 'string') {
    return value.replace(/;/g, '');
  }
  if (Array.isArray(value)) {
    return value.map(removeSemicolons);
  }
  if (value !== null && typeof value === 'object') {
    const result = {};
    Object.keys(value).forEach((key) => {
      result[removeSemicolons(key)] = removeSemicolons(value[key]);
    });
    return result;
  }
  return value;
}

function toQueryString(params) {
  return Object
    .keys(params)
    .map(key => `${key}=${encodeURIComponent(params[key])}`)
    .join('&');
}

/**
 * Payment Object
 * @link https://developers.ecommpay.com/en/en_PP_Parameters.html
 *
 * @property {string} accountToken
 * @property {string} bestBefore
 * @property {string} cardOperationType @deprecated Use {@link operationType} instead
 * @property {string} operationType
 * @property {string} cashierDefaultMode
 * @property {string} cashierForceMode
 * @property {boolean} cashierManualInput
 * @property {number} cashierMaxValue
 * @property {number} cashierMinValue
 * @property {boolean} closeOnMissclick
 * @property {string} cssModalWrap
 * @property {string} customerId
 * @property {boolean} forceAcsNewWindow
 * @property {string} forcePaymentMethod
 * @property {string} languageCode
 * @property {string} listPaymentBlock
 * @property {string} merchantFailUrl
 * @property {string} merchantSuccessUrl
 * @property {string} mode
 * @property {number} paymentAmount
 * @property {string} paymentCurrency
 * @property {string} paymentDescription
 * @property {string} paymentId
 * @property {boolean} recurringRegister
 * @property {string} customerFirstName
 * @property {string} customerLastName
 * @property {string} customerPhone
 * @property {string} customerEmail
 * @property {string} customerCountry
 * @property {string} customerState
 * @property {string} customerCity
 * @property {string} customerDayOfBirth
 * @property {string} customerSsn
 * @property {string} billingPostal
 * @property {string} billingCountry
 * @property {string} billingRegion
 * @property {string} billingAddress
 * @property {boolean} redirect
 * @property {string} redirectFailMode
 * @property {string} redirectFailUrl
 * @property {boolean} redirectOnMobile
 * @property {string} redirectSuccessMode
 * @property {string} redirectSuccessUrl
 * @property {string} redirectTokenizeMode
 * @property {string} redirectTokenizeUrl
 * @property {string} regionCode
 * @property {string} targetElement
 * @property {number} terminalId
 * @property {string} baseurl
 * @property {string} paymentExtraParam
 * @property {string} frameMode
 * @property {string} bookingInfo
 */
class Payment {
  /**
   * Constructor
   *
   * @param projectId Project ID
   * @param salt Secret salt
   * @param obj {Object} Configuration object
   * @param url {string} Base URL
   */
  constructor(projectId, salt, obj = {}, url = 'https://paymentpage.ecommpay.com') {
    this.salt = salt;
    this.baseURI = url;
    this.params = {
      project_id: projectId,
      interface_type: JSON.stringify({ id: 22 }),
    };

    // set up params via constructor
    Object.entries(obj).forEach(([key, val]) => {
      const desc = Object.getOwnPropertyDescriptor(Payment.prototype, key);
      if (desc && desc.set) {
        this[key] = val;
      } else {
        this.params[key] = val;
      }
    });

    // return Proxy for proper params setting
    return new Proxy(this, {
      set(object, prop, val) {
        const desc = Object.getOwnPropertyDescriptor(Payment.prototype, prop);
        if (desc && desc.set) {
          // eslint-disable-next-line no-param-reassign
          object[prop] = val;
        } else {
          // eslint-disable-next-line no-param-reassign
          object.params[prop.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase()] = val;
        }
        return true;
      },
    });
  }

  /**
   * GET query string. Semicolons are removed from parameter names and values
   *
   * @returns {string} Query string
   */
  getQueryString() {
    return toQueryString(removeSemicolons(this.params));
  }

  /**
   * Get full URL. Semicolons are removed from parameter names and values
   *
   * @returns {string} URL for payment terminal
   */
  getUrl() {
    const params = removeSemicolons(this.params);
    const signature = signer(params, this.salt);

    return `${this.baseURI}/payment?${toQueryString(params)}&signature=${encodeURIComponent(signature)}`;
  }

  /**
   * Set cashier predefined amounts
   *
   * @param {Object|string} values Array of predefined amounts
   */
  set cashierPredefinedAmounts(values) {
    this.params.cashier_predefined_amounts = Array.isArray(values) ? values.join(',') : values;
  }

  /**
   * Set cach voucher data according to FZ-54 (for Orange Data provider)
   *
   * @param {Object} data
   */
  set cashVoucherData(data) {
    this.params.cash_voucher_data = Buffer.from(JSON.stringify(data)).toString('base64');
  }

  /**
   * Set booking info
   *
   * @param {Object} data
   */
  set bookingInfo(data) {
    if (!data) {
      throw new Error('bookingInfo is invalid or empty');
    }

    const json = JSON.stringify(data);

    if (json === '' || json === '{}') {
      throw new Error('bookingInfo cannot be empty');
    }

    this.params.booking_info = Buffer.from(json).toString('base64');
  }

  set cardOperationType(value) {
    // eslint-disable-next-line no-console
    console.warn('The property "cardOperationType" is deprecated and will be removed in a future version. Please use "operationType" instead.');
    this.params.operation_type = value;
  }
}

module.exports = Payment;
