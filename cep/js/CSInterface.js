/* Minimal Adobe CEP bridge (CSInterface subset), based on Adobe CEP-Resources (MIT). */
'use strict';

var SystemPath = {
  USER_DATA: 0,
  COMMON_FILES: 1,
  MY_DOCUMENTS: 2,
  APPLICATION: 3,
  EXTENSION: 4,
  DESKTOP: 6
};

function CSInterface() {
  this._cep = window.__adobe_cep__ || null;
  this.hostEnv = null;
  if (this._cep) {
    try { this.hostEnv = JSON.parse(this._cep.getHostEnvironment()); } catch (e) {}
  }
}

CSInterface.prototype.getHostEnvironment = function () {
  return this.hostEnv || {};
};

CSInterface.prototype.evalScript = function (script, callback) {
  if (!callback) callback = function () {};
  if (this._cep) {
    this._cep.evalScript(script, callback);
  } else {
    setTimeout(function () {
      callback('{"ok":false,"error":"Not running inside Adobe CEP"}');
    }, 0);
  }
};

CSInterface.prototype.getSystemPath = function (pathType) {
  if (!this._cep) return '.';
  var raw = decodeURIComponent(this._cep.getSystemPath(pathType));
  if (raw.indexOf('file://') === 0) {
    raw = raw.slice(7);
    if (raw.charAt(0) === '/' && raw.charAt(2) === ':') raw = raw.slice(1);
  }
  return raw;
};

CSInterface.prototype.isInCEP = function () {
  return !!this._cep;
};

CSInterface.prototype.getExtensionID = function () {
  try { return this._cep.getExtensionId(); } catch (e) { return 'com.aebridge.mcp.panel'; }
};
