"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.liveFeed = void 0;
exports.publishBall = publishBall;
const events_1 = require("events");
exports.liveFeed = new events_1.EventEmitter();
function publishBall(ball) {
    exports.liveFeed.emit("ball", ball);
}
