import type {
	Icon,
	IHookFunctions,
	INodeType,
	INodeTypeDescription,
	IWebhookFunctions,
	IWebhookResponseData,
} from 'n8n-workflow';
import { NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';
import { BASE_URL } from '../../credentials/WhatsAppRetentionStackApi.credentials';

const EVENTS = [
	{ name: 'Message Received', value: 'message', description: 'A new incoming message' },
	{ name: 'Any Message', value: 'message.any', description: 'Incoming and outgoing messages' },
	{ name: 'Message Ack', value: 'message.ack', description: 'Sent, delivered or read receipt' },
	{ name: 'Message Reaction', value: 'message.reaction' },
	{ name: 'Message Edited', value: 'message.edited' },
	{ name: 'Message Revoked', value: 'message.revoked' },
	{ name: 'Group Join', value: 'group.join' },
	{ name: 'Group Leave', value: 'group.leave' },
	{ name: 'Session Status', value: 'session.status', description: 'Session connected, disconnected, or other state changes' },
];

/** True for addresses WhatsApp's servers cannot reach: localhost, private ranges, .local names. */
export const isLocalAddress = (url: string): boolean => {
	let host: string;
	try {
		host = new URL(url).hostname;
	} catch {
		return false;
	}
	return (
		host === 'localhost' ||
		/\.(localhost|local|internal)$/i.test(host) ||
		/^(127|10|0)\./.test(host) ||
		/^192\.168\./.test(host) ||
		/^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
		host === '[::1]'
	);
};

export class WhatsAppRetentionStackTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'WhatsApp by Retention Stack Trigger',
		name: 'whatsAppRetentionStackTrigger',
		icon: { light: 'file:whatsapp.svg', dark: 'file:whatsapp.dark.svg' } as Icon,
		group: ['trigger'],
		version: 1,
		subtitle: '={{ $parameter["events"].join(", ") }}',
		description: 'Starts the workflow when a WhatsApp message or event arrives',
		defaults: { name: 'WhatsApp Trigger' },
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'whatsAppRetentionStackApi', required: true }],
		webhooks: [{ name: 'default', httpMethod: 'POST', responseMode: 'onReceived', path: 'webhook' }],
		properties: [
			{
				displayName: 'Session',
				name: 'session',
				type: 'string',
				default: 'default',
				required: true,
				description: 'Session to listen on. Leave as default with a session token; with an account key, enter the session name.',
			},
			{
				displayName: 'Events',
				name: 'events',
				type: 'multiOptions',
				options: EVENTS,
				default: ['message'],
				required: true,
			},
		],
	};

	webhookMethods = {
		default: {
			async checkExists(this: IHookFunctions): Promise<boolean> {
				const url = this.getNodeWebhookUrl('default') as string;
				const session = this.getNodeParameter('session') as string;
				try {
					const res = await this.helpers.httpRequestWithAuthentication.call(this, 'whatsAppRetentionStackApi', {
						method: 'GET',
						url: `${BASE_URL}/v1/sessions/${encodeURIComponent(session)}`,
						json: true,
					});
					return JSON.stringify(res).includes(url);
				} catch (error) {
					// Not proof the webhook is absent — the lookup itself failed. Log it so a
					// bad session or key is visible, and report "not registered" so create() runs.
					this.logger.warn(
						`WhatsApp trigger: could not check webhooks for session "${session}": ${
							error instanceof Error ? error.message : String(error)
						}`,
					);
					return false;
				}
			},
			async create(this: IHookFunctions): Promise<boolean> {
				const url = this.getNodeWebhookUrl('default') as string;
				const session = this.getNodeParameter('session') as string;
				const events = this.getNodeParameter('events') as string[];
				if (isLocalAddress(url)) {
					throw new NodeOperationError(
						this.getNode(),
						'WhatsApp cannot reach this n8n at its current address',
						{
							description:
								'Incoming messages are sent from the internet, so a localhost or private address cannot receive them. Expose n8n through a tunnel (for example ngrok or Cloudflare Tunnel) and set the WEBHOOK_URL environment variable to that public address, then activate the workflow again.',
						},
					);
				}
				await this.helpers.httpRequestWithAuthentication.call(this, 'whatsAppRetentionStackApi', {
					method: 'POST',
					url: `${BASE_URL}/v1/sessions/${encodeURIComponent(session)}/webhooks`,
					body: { webhookUrl: url, events },
					json: true,
				});
				return true;
			},
			async delete(this: IHookFunctions): Promise<boolean> {
				const url = this.getNodeWebhookUrl('default') as string;
				const session = this.getNodeParameter('session') as string;
				try {
					await this.helpers.httpRequestWithAuthentication.call(this, 'whatsAppRetentionStackApi', {
						method: 'DELETE',
						url: `${BASE_URL}/v1/sessions/${encodeURIComponent(session)}/webhooks`,
						body: { webhookUrl: url },
						json: true,
					});
				} catch (error) {
					// Deactivation should still succeed if the webhook is already gone, but a
					// real failure would otherwise leave it registered silently.
					this.logger.warn(
						`WhatsApp trigger: could not remove webhook for session "${session}": ${
							error instanceof Error ? error.message : String(error)
						}`,
					);
				}
				return true;
			},
		},
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		return { workflowData: [this.helpers.returnJsonArray(this.getBodyData())] };
	}
}
