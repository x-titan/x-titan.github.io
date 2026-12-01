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

  get status() {
    if (this.#controller?.signal.aborted)
      return "aborted" // last request was aborted
    if (this.#promise)
      return "pending" // waiting for a response
    return "idle" // last request resolved successfully
  }

  abort(reason) {
    if (this.#controller)
      this.#controller.abort(reason)
  }

  /**
   * @param {string} pathname
   */
  async request(pathname) {
    const url = new URL(pathname, this.#url.origin)
    if (url.origin !== this.#url.origin)
      throw new Error("Unexpected external link caught: " + url.origin)

    this.abort() // abort previous pending request

    const controller = new AbortController()
    const promise = fetch(url, {
      method: "GET",
      signal: controller.signal,
    })

    // store controller and promise for the new request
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
        throw new Error("The page " + new URL(response.url).pathname + " not found")
      if (!response.ok)
        throw new Error("HTTP " + response.status + " " + response.statusText)

      const text = await response.text()

      if(signal.aborted)
        return // catch AbortSignal
      return text
    } catch (error) {
      if (signal.aborted) return // catch AbortSignal
      throw error
    } finally {
      // if the current promise belongs to the latest request
      if (signal === this.#controller?.signal) {
        this.#promise = null // clear only if the latest request is anyway finished
        if (!signal.aborted) {
          this.#controller = null // clear only if the latest request is not aborted
        }
      }
    }
  }
}