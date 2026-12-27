
import { EventEmitter } from "events";
import { Ball } from "@prisma/client";

export const liveFeed = new EventEmitter();

export function publishBall(ball: Ball) {
  liveFeed.emit("ball", ball);
}
