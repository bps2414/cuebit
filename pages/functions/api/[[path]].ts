/** Hands every /api call, WebSockets included, to the Worker. */
export const onRequest = ({ request, env }: { request: Request; env: { API: { fetch(r: Request): Promise<Response> } } }) => env.API.fetch(request)
