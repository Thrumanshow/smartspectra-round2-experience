package app.lumenpause

// Define window.lumenPauseBridge para la interfaz web (mismo contrato que usa Electron).
// Las señales y estados llegan desde Kotlin mediante window.__lumenEmit.
val BRIDGE_SHIM: String = """
(function () {
  if (window.lumenPauseBridge) { return; }
  var signalListeners = [];
  var statusListeners = [];

  function dispatch(list, payload) {
    list.slice().forEach(function (cb) {
      try { cb(payload); } catch (e) {}
    });
  }

  window.__lumenEmit = function (kind, json) {
    var payload;
    try { payload = JSON.parse(json); } catch (e) { return; }
    dispatch(kind === "signal" ? signalListeners : statusListeners, payload);
  };

  function subscribe(list, cb) {
    if (typeof cb !== "function") { throw new TypeError("Se necesita una funcion."); }
    list.push(cb);
    return function () {
      var i = list.indexOf(cb);
      if (i >= 0) { list.splice(i, 1); }
    };
  }

  function call(method) {
    return new Promise(function (resolve, reject) {
      var result;
      try {
        result = JSON.parse(window.LumenNative[method]());
      } catch (e) {
        reject(new Error("El puente nativo no esta disponible."));
        return;
      }
      if (result && result.ok) { resolve(result); }
      else { reject(new Error((result && result.error) || "Error del puente nativo.")); }
    });
  }

  window.lumenPauseBridge = {
    mode: "real",
    fallback: false,
    start: function () { return call("start"); },
    stop: function () { return call("stop"); },
    forgetKey: function () { return call("forgetKey"); },
    onSignal: function (cb) { return subscribe(signalListeners, cb); },
    onStatus: function (cb) { return subscribe(statusListeners, cb); }
  };
})();
"""
