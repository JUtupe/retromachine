import { SubscribeMessage } from "@nestjs/websockets";
import type { Socket } from "socket.io";

/**
 * `@SubscribeMessage` for one map of commands: it takes only their names, and
 * only handlers that accept the payload of the named command.
 */
export const createCommandDecorator =
  <Commands>() =>
  <Name extends keyof Commands & string>(name: Name) =>
  <Handler extends (client: Socket, payload: Commands[Name]) => unknown>(
    target: object,
    key: string | symbol,
    descriptor: TypedPropertyDescriptor<Handler>,
  ) => {
    SubscribeMessage(name)(target, key, descriptor);
  };
