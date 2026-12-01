import Path from "./path.js"

class IDK {
  /** @type {?Promise<Response>} */
  #fetchPromise = null
  /** @type {?AbortController} */
  #abortController = null
  /** @type {?string} */
  #targetURL

  /** @type {?Function} */
  beforeFetch = null
  /** @type {?Function} */
  afterSuccessFetch = null
  /** @type {?Function} */
  afterFailFetch = null

  querySelector
  openExternalLink
  autoInsertIndexHTML
  autoExtHTML
  base

  /**
   * @param {{
   * querySelector?: string,
   * autoExtHTML?: boolean,
   * autoInsertIndexHTML?: boolean
   * base?: string
   * openExternalLink?: boolean
   * }} config
   */
  constructor(config) {
    this.querySelector = config.querySelector || "body"
    this.autoExtHTML = config.autoExtHTML || false
    this.autoInsertIndexHTML = config.autoInsertIndexHTML || false
    this.base = config.base || location.origin
    this.openExternalLink = config.openExternalLink || true
  }

  abort(reason) {
    let hasController = !!this.#abortController
    if (hasController)
      this.#abortController.abort(reason)
    this.#abortController = null
    return hasController
  }

  #processExternal(url) {
    let isExternal = url.origin !== this.base
    if (isExternal && this.openExternalLink) {
      let w = window.open(url, "_blank")
      if (w) w.focus()
    }
    return isExternal
  }

  async open(pathname = "/", pushHitory = true) {
    let url = new URL(pathname, this.base)

    if (this.#processExternal(url)) {
      return false
    }

    let isAborted = this.abort("router_open")

    if (this.beforeFetch) {
      this.beforeFetch(url, isAborted)
    }

    let controller = new AbortController()
    let promise = fetch(url, {
      method: "GET",
      signal: controller.signal,
    })

    this.#abortController = controller
    this.#fetchPromise = promise
    this.#targetURL = url

    try {
      const response = await promise

      if (response.status === 404)
        throw new Error("The page " + url.pathname + " not fount")
      if (!response.ok)
        throw new Error("HTTP " + response.status + " " + response.statusText)

      const raw = await response.text()
      const newHTML = new DOMParser.parseFromString(raw,"text/html")
      const newbody = newHTML.querySelector(this.querySelector) || newHTML.body

    } catch (error) {

    }

  }


}

globalThis.Path = Path
globalThis.Router = IDK
globalThis.r = new IDK({
  autoInsertIndexHTML: true,
  autoExtHTML: false
})