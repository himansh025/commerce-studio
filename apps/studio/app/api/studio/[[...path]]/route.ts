import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  activate,
  createPage,
  getPage,
  listWorkspace,
  publish,
  register,
  saveDraft,
  session,
  sessionSeconds,
  signIn,
  signOut,
  StudioError,
  updatePage,
} from "@commerce-studio/data";

const cookie = "commerce_session";
const uuid = z.uuid();
const slug = z
  .string()
  .min(1)
  .max(60)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const generation = z.number().int().nonnegative();
const credentials = z.strictObject({
  email: z
    .email()
    .max(254)
    .transform((email) => email.toLowerCase()),
  password: z.string().min(12).max(128),
});
const create = z.strictObject({
  slug,
  title: z.string().trim().min(1).max(120),
  template: z.enum(["sample", "hero", "blank"]),
});
type Params = { params: Promise<{ path?: string[] }> };

function response(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

async function readBody<T>(
  request: NextRequest,
  codec: z.ZodType<T>,
): Promise<T> {
  const reader = request.body?.getReader();
  if (
    !reader ||
    request.headers.get("content-type")?.split(";")[0] !== "application/json"
  ) {
    throw new StudioError(415, "Send an application/json body");
  }
  const decoder = new TextDecoder();
  let size = 0,
    body = "";
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > 2 * 1024 * 1024 + 4096) {
        await reader.cancel();
        throw new StudioError(413, "Request is too large");
      }
      body += decoder.decode(chunk.value, { stream: true });
    }
    body += decoder.decode();
    let parsed: unknown;
    try {
      parsed = JSON.parse(body);
    } catch {
      throw new StudioError(400, "Invalid JSON");
    }
    const result = codec.safeParse(parsed);
    if (!result.success)
      throw new StudioError(
        422,
        result.error.issues[0]?.message ?? "Invalid request",
      );
    return result.data;
  } finally {
    reader.releaseLock();
  }
}

async function handle(request: NextRequest, context: Params) {
  try {
    const path = (await context.params).path ?? [];
    const [route, id, ...extra] = path;
    const method = request.method;
    if (extra.length) throw new StudioError(404, "Route not found");
    const token = request.cookies.get(cookie)?.value;
    if (method !== "GET") {
      const allowed = process.env.STUDIO_ORIGIN ?? request.nextUrl.origin;
      if (request.headers.get("origin") !== allowed)
        throw new StudioError(403, "Request origin is not permitted");
    }
    const cookieOptions = {
      httpOnly: true,
      sameSite: "lax" as const,
      path: "/",
      secure: (process.env.STUDIO_ORIGIN ?? request.nextUrl.origin).startsWith(
        "https:",
      ),
    };
    if (route === "register" && !id && method === "POST") {
      if (process.env.STUDIO_ALLOW_REGISTRATION !== "true")
        throw new StudioError(403, "Workspace registration is disabled");
      const body = await readBody(request, credentials.extend({ slug }));
      await register(body.email, body.password, body.slug);
      const result = response({ signedIn: true }, 201);
      result.cookies.set(cookie, await signIn(body.email, body.password), {
        ...cookieOptions,
        maxAge: sessionSeconds,
      });
      return result;
    }
    if (route === "login" && !id && method === "POST") {
      const body = await readBody(request, credentials);
      const result = response({ signedIn: true });
      result.cookies.set(cookie, await signIn(body.email, body.password), {
        ...cookieOptions,
        maxAge: sessionSeconds,
      });
      return result;
    }
    if (route === "logout" && !id && method === "POST") {
      await signOut(token);
      const result = response({ signedIn: false });
      result.cookies.set(cookie, "", { ...cookieOptions, maxAge: 0 });
      return result;
    }

    const identity = await session(token);
    if (!identity) throw new StudioError(401, "Sign in to continue");
    const workspace = identity.workspace_id;
    if (!route && method === "GET") {
      return response({
        ...(await listWorkspace(workspace)),
        slug: identity.slug,
      });
    }
    if (route === "pages" && !id && method === "POST") {
      return response(
        await createPage(workspace, await readBody(request, create)),
        201,
      );
    }
    if (route === "pages" && uuid.safeParse(id).success && id) {
      if (method === "GET") return response(await getPage(workspace, id));
      if (method === "PUT") {
        const body = await readBody(
          request,
          z.union([
            z.strictObject({ revision: uuid, title: create.shape.title, slug }),
            z.strictObject({ revision: uuid, archive: z.literal(true) }),
          ]),
        );
        const { revision, ...metadata } = body;
        await updatePage(workspace, id, revision, metadata);
        return response({ updated: true });
      }
      if (method === "PATCH") {
        const body = await readBody(
          request,
          z.strictObject({ revision: uuid, document: z.unknown() }),
        );
        return response(
          await saveDraft(workspace, id, body.revision, body.document),
        );
      }
    }
    if (route === "publish" && !id && method === "POST") {
      const body = await readBody(
        request,
        z.strictObject({ generation, revisions: z.record(uuid, uuid) }),
      );
      return response(
        await publish(workspace, body.generation, body.revisions),
        201,
      );
    }
    if (
      route === "releases" &&
      id &&
      uuid.safeParse(id).success &&
      method === "POST"
    ) {
      const body = await readBody(request, z.strictObject({ generation }));
      await activate(workspace, id, body.generation);
      return response({ release: id });
    }
    throw new StudioError(404, "Route not found");
  } catch (error) {
    if (error instanceof StudioError)
      return response({ error: error.message }, error.status);
    console.error(
      "Studio request failed",
      error instanceof Error ? error.name : "Unknown error",
    );
    return response({ error: "The workspace service is unavailable" }, 503);
  }
}

export const GET = handle;
export const POST = handle;
export const PATCH = handle;

export const PUT = handle;
