"use strict";

Object.defineProperty(exports, "__esModule", {
  value: true
});
exports.isFunction = isFunction;
function isFunction(value) {
  return typeof value === 'function' || !!value?.then;
}