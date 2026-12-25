export default {
  fetch(_req: Request, env: { ASSETS: Fetcher }): Promise<Response> { return env.ASSETS.fetch(_req); }
};
