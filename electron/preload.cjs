"use strict";

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("lumenPauseBridge", {
  mode: "real",

  start() {
    return ipcRenderer.invoke("lumen:start");
  },

  stop() {
    return ipcRenderer.invoke("lumen:stop");
  },

  onSignal(callback) {
    if (typeof callback !== "function") {
      throw new TypeError("onSignal necesita una función.");
    }

    const listener = (_event, signal) => callback(signal);
    ipcRenderer.on("lumen:signal", listener);

    return () => {
      ipcRenderer.removeListener("lumen:signal", listener);
    };
  },

  onStatus(callback) {
    if (typeof callback !== "function") {
      throw new TypeError("onStatus necesita una función.");
    }

    const listener = (_event, status) => callback(status);
    ipcRenderer.on("lumen:status", listener);

    return () => {
      ipcRenderer.removeListener("lumen:status", listener);
    };
  }
});
