/**
 * A2A 1.0 wire types — the minimal subset protoContent needs as a *caller*
 * into the agent fleet (jon et al.).
 *
 * A 1.0 Part is member-discriminated: the payload lives under `content`
 * tagged with `$case` ("text" | "data" | "file"), and a custom DataPart
 * carries a `metadata.mimeType` discriminator. Some runtimes emit the
 * flattened proto-JSON / 0.3 shape (`{kind, text}` / `{kind, data}`), so the
 * readers in client.ts accept both. See jon's `protolabs_a2a/parts.py`.
 */

export interface A2APart {
  // member-discriminated 1.0 shape
  content?: { $case: "text" | "data" | "file"; value: unknown };
  metadata?: { mimeType?: string } & Record<string, unknown>;
  mediaType?: string;
  filename?: string;
  // flattened / 0.3 fallback shapes
  kind?: string;
  text?: string;
  data?: unknown;
}

export interface A2AMessage {
  role: "user" | "agent";
  parts: A2APart[];
  messageId: string;
  metadata?: Record<string, unknown>;
}

export interface A2ATaskStatus {
  state?: string;
  message?: A2AMessage;
}

/** A `message/send` / `tasks/get` result — either an inline Message or a Task. */
export interface A2AResult {
  id?: string;
  status?: A2ATaskStatus;
  artifacts?: { parts?: A2APart[] }[];
  parts?: A2APart[];
}
