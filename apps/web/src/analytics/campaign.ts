const CAMPAIGN_KEYS = ["utm_source", "utm_medium", "utm_campaign"];
/** Labels only: no e-mails, links or sentences. */
const CAMPAIGN_VALUE = /^[\w.-]{1,50}$/;

/**
 * The campaign from the query string of a link, as a query string of its own.
 * Nothing else from the address may leave the browser.
 */
export const readCampaign = (search: string): string => {
  const params = new URLSearchParams(search);
  const campaign = new URLSearchParams();
  for (const key of CAMPAIGN_KEYS) {
    const value = params.get(key);
    if (value && CAMPAIGN_VALUE.test(value)) campaign.set(key, value);
  }
  const query = campaign.toString();
  return query && `?${query}`;
};
