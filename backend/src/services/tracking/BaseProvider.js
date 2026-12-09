/**
 * BaseProvider defines the standard contract for every tracking provider adapter
 * (AfterShip, EasyPost, Direct Courier APIs, and clearly-labeled Demonstration mode).
 */
export default class BaseProvider {
  constructor(name) {
    this.name = name;
  }

  isConfigured() {
    return false;
  }

  async track(_trackingNumber, _courierSlug) {
    throw new Error(`track() not implemented by provider ${this.name}`);
  }
}
