const htmlTextArea = document.getElementById("html-textarea")
const cssTextArea = document.getElementById("css-textarea")
const jsTextArea = document.getElementById("js-textarea")
const output = document.getElementById("html-output")
const consoleOutput = document.getElementById("console-output")

const logToConsole = (type, message) => {
  const div = document.createElement("div")
  div.textContent = `[${type.toUpperCase()}] ${message}`
  consoleOutput.appendChild(div)
}

window.addEventListener("message", e => {
  if (e.data && e.data.type && e.data.message) {
    logToConsole(e.data.type, e.data.message)
  }
})

const update = () => {
  consoleOutput.innerHTML = ""

  const userCode = jsTextArea.value
  let wrappedJS = ""

  try {
    new Function(userCode)

    wrappedJS = `
      (function() {
        const oldLog = console.log
        const oldWarn = console.warn
        const oldError = console.error

        console.log = (...args) => parent.postMessage({ type: "log", message: args.join(" ") }, "*")
        console.warn = (...args) => parent.postMessage({ type: "warn", message: args.join(" ") }, "*")
        console.error = (...args) => parent.postMessage({ type: "error", message: args.join(" ") }, "*")

        window.onerror = function(message, source, lineno, colno, error) {
          parent.postMessage({ type: "error", message: message + " at " + lineno + ":" + colno }, "*")
          return true
        }

        window.onunhandledrejection = function(event) {
          parent.postMessage({ type: "error", message: "Unhandled Promise Rejection: " + event.reason }, "*")
        }

        try {
          ${userCode}
        } catch(e) {
          parent.postMessage({ type: "error", message: e.message }, "*")
        }
      })()
    `
  } catch (syntaxError) {
    logToConsole("error", "Syntax Error: " + syntaxError.message)
    wrappedJS = "" 
  }

  output.srcdoc = `
    ${htmlTextArea.value}
    <style>${cssTextArea.value}</style>
    <script>${wrappedJS}<\/script>
  `
}

[htmlTextArea, cssTextArea, jsTextArea].forEach(el => {
  el.addEventListener("input", update)

  el.addEventListener("keydown", e => {
    const pairs = {"(": ")", "[": "]", "{": "}", '"': '"', "'": "'", "<": ">"}

    if (pairs[e.key]) {
      e.preventDefault()
      const start = el.selectionStart
      const end = el.selectionEnd
      el.value = el.value.slice(0, start) + e.key + pairs[e.key] + el.value.slice(end)
      el.selectionStart = el.selectionEnd = start + 1
      update()
    }

    if (e.key === "Tab") {
      e.preventDefault()
      const start = el.selectionStart
      const end = el.selectionEnd
      el.value = el.value.slice(0, start) + "  " + el.value.slice(end)
      el.selectionStart = el.selectionEnd = start + 2
      update()
    }
  })
})

update()
