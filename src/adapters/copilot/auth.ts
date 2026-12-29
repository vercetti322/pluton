import {
  PlutonCopilotAuthBeginOptions,
  PlutonCopilotAuthAdvanceOptions,
  PlutonCopilotClient,
} from './types';

/** authenticated copilot account */
let authenticatedAccountId: string | undefined;

/**
 * Mark the logged in copilot account as so
 * 
 * @param accountId copilot account id
 */
export function setAuthenticatedAccountId(accountId: string) {
  authenticatedAccountId = accountId;
}

/**
 * Retrieve the logged in copilot account
 * 
 * @returns copilot account
 */
export function getAuthenticatedAccountId() {
  return authenticatedAccountId;
}

/**
 * Retrieve the list of user copilot accounts.
 *
 * @param client singleton copilot client
 * @returns list of user accounts
 */
export async function getCopilotAccounts(client: PlutonCopilotClient) {
  return client.rpc.account.list();
}

/**
 * Retrieve the list of copilot auth providers
 * (personal, enterprise or M365)
 *
 * @param client singleton copilot client
 * @returns list of auth providers
 */
export async function getCopilotAuthProviders(client: PlutonCopilotClient) {
  return client.rpc.account.authProvider.list();
}

/**
 * Start the proccess of copilot sign-in and return the
 * 'flow-id' to be used by copilot's advance method
 *
 * @param client singleton copilot client
 * @param options parameters for starting login
 * @returns An opaque authentication identifier owned by the SDK connection.
 */
export async function beginCopilotAuthentication(
  client: PlutonCopilotClient,
  options: PlutonCopilotAuthBeginOptions,
) {
  return client.rpc.account.authenticate.begin(options);
}

/**
 * Advance the process of copilot sign-in after the begin
 * method returned the 'flow-id' to register user
 *
 * @param client singleton copilot client
 * @param options parameters for advancing login
 * @returns The next action/terminal result of a connection-owned auth flow.
 */
export async function advanceCopilotAuthentication(
  client: PlutonCopilotClient,
  options: PlutonCopilotAuthAdvanceOptions,
) {
  return client.rpc.account.authenticate.advance(options);
}

/**
 * Log out copilot's specific user authentication.
 *
 * @param client singleton copilot client
 * @param accountId unique ID of the copilot account
 * @returns empty promise for await
 */
export async function logoutCopilotAccount(
  client: PlutonCopilotClient,
  accountId: string,
) {
  return client.rpc.account.logout({ accountId });
}

/**
 * Cancel an ongoing Copilot authentication flow.
 *
 * @param client Copilot client that owns the flow
 * @param flowId ID returned by beginCopilotAuthentication
 */
export async function cancelCopilotAuthentication(
  client: PlutonCopilotClient,
  flowId: string,
): Promise<void> {
  await client.rpc.account.authenticate.cancel({ flowId });
}
