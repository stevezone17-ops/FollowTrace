/** Browser POSTs that use ambient session cookies must originate here. */
export function isSameOriginPost(requestUrl: string, origin: string | null, fetchSite: string | null): boolean {
  return origin === new URL(requestUrl).origin && fetchSite !== "cross-site";
}
