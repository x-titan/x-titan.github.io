export default class Fetcher {
  /** @type {?Promise<Response>} */
  #promise
  /** @type {?AbortController} */
  #controller
  /** @type {URL} */
  #url

  /**
   * @param {string | URL} origin
   * @param {{
  //  * allowProceedExternalLink?: boolean,
   * autoProceedIndexHTML?: boolean,
   * autoProceedExtHTML?: boolean,
   * }} [setting]
   */
  constructor(origin, setting) {
    try {
      this.#url = new URL(origin)
    } catch {
      throw new TypeError("Unexpected argument. The `origin` should be a string or URL instance")
    }

    if (!setting) setting = {}

    // this.allowProceedExternalLink
    //   = setting.allowProceedExternalLink || false
    this.autoProceedIndexHTML
      = setting.autoProceedIndexHTML || false
    this.autoProceedExtHTML
      = setting.autoProceedExtHTML || false
  }

  get origin() { return this.#url.origin }

  get status(){
    if(this.#controller?.signal.aborted)
      return "aborted"
    if(this.#promise) 
      return "proceeding"
    return "idle"
  }

  abort(reason) {
    if (this.#controller)
      this.#controller.abort(reason)
    this.#controller = null
  }

  /**
   * @param {string} pathname
   */
  async request(pathname) {
    const url = new URL(pathname, this.#url.origin)
    if (url.origin !== this.#url.origin)
      throw new Error("Unexpected external link caught: " + url.origin)

    this.abort()

    const controller = new AbortController()
    const promise = fetch(url, {
      method: "GET",
      signal: controller.signal,
    })

    this.#controller = controller
    this.#promise = promise

    return this.#proceedPromise(promise, controller.signal)
  }

  /**
   * @param {Promise<Response>} promise
   * @param {AbortSignal} signal 
   */
  async #proceedPromise(promise, signal) {
    try {
      const response = await promise

      if (response.status === 404)
        throw new Error("The page " + url.pathname + " not fount")
      if (!response.ok)
        throw new Error("HTTP " + response.status + " " + response.statusText)

      return await response.text()
    } catch (error) {
      if(signal.aborted) return // catch AbortSignal
      throw error
    } finally {
      // if the current Proceed `promise` is a latest then clear
      if(signal === this.#controller.signal){
        this.#promise = null
      }
    }
  }
}