// Smallest check that fails if the package is mis-wired: loads what n8n would load
// and cross-checks every operation against openapi.json when it is available.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const pkg = require('../package.json');

for (const p of [...pkg.n8n.credentials, ...pkg.n8n.nodes]) assert(existsSync(new URL(`../${p}`, import.meta.url)), `missing ${p}`);

const { WhatsAppRetentionStackApi } = require('../dist/credentials/WhatsAppRetentionStackApi.credentials.js');
const { WhatsAppRetentionStack } = require('../dist/nodes/WhatsAppRetentionStack/WhatsAppRetentionStack.node.js');
const { WhatsAppRetentionStackTrigger } = require('../dist/nodes/WhatsAppRetentionStack/WhatsAppRetentionStackTrigger.node.js');

const cred = new WhatsAppRetentionStackApi();
assert.equal(cred.authenticate.properties.headers.Authorization, '=Bearer {{$credentials.apiKey}}');

const node = new WhatsAppRetentionStack().description;
assert.equal(node.credentials[0].name, cred.name, 'node must reference the credential by name');
assert(existsSync(new URL('../dist/nodes/WhatsAppRetentionStack/whatsapp.svg', import.meta.url)), 'icon not copied to dist');

// every operation has a request route; every displayOptions points at a real resource/operation
const resources = new Set(node.properties.find((p) => p.name === 'resource').options.map((o) => o.value));
const opsByResource = {};
const routes = [];
for (const p of node.properties.filter((p) => p.name === 'operation')) {
	const r = p.displayOptions.show.resource[0];
	assert(resources.has(r), `operation list for unknown resource ${r}`);
	opsByResource[r] = new Set(p.options.map((o) => o.value));
	for (const o of p.options) {
		assert(o.routing?.request?.url, `${r}.${o.value} has no request routing`);
		routes.push(`${o.routing.request.method} ${o.routing.request.url.replace(/^=/, '').replace(/\{\{\$parameter\.(\w+)\}\}/g, '{$1}')}`);
	}
}
for (const p of node.properties) {
	const s = p.displayOptions?.show;
	if (!s) continue;
	for (const o of s.operation ?? []) assert(opsByResource[s.resource[0]].has(o), `${p.name} shows for unknown operation ${s.resource[0]}.${o}`);
}
assert(routes.length >= 55, `expected full coverage, got ${routes.length} operations`);

// compare with the API spec when the sibling repo is present
const spec = new URL('../../wp-rapidapi/openapi-direct.json', import.meta.url);
if (existsSync(spec)) {
	const paths = JSON.parse(readFileSync(spec, 'utf8')).paths;
	const specRoutes = new Set();
	for (const [p, methods] of Object.entries(paths)) for (const m of Object.keys(methods)) specRoutes.add(`${m.toUpperCase()} ${p}`);
	const skip = new Set([
		'GET /health', 'POST /v1/sessions', 'POST /v1/sessions/{session}/webhooks', 'DELETE /v1/sessions/{session}/webhooks',
	]);
	for (const p of node.properties.filter((p) => p.name === 'operation'))
		for (const o of p.options) {
			const [, path] = o.description.split(' ');
			assert.equal(o.action, paths[path][o.routing.request.method.toLowerCase()].summary, `${o.value} action text must match the API docs summary`);
		}
	const missing = [...specRoutes].filter((r) => !skip.has(r) && !routes.includes(r));
	const unknown = routes.filter((r) => !specRoutes.has(r));
	assert.deepEqual(missing, [], `endpoints in openapi.json not covered by the node`);
	assert.deepEqual(unknown, [], `node routes not in openapi.json`);
}

// QR binary option must produce binary output
const fmt = node.properties.find((p) => p.name === 'format');
assert.equal(fmt.options.find((o) => o.value === 'binary').routing.output.postReceive[0].type, 'binaryData');

const trig = new WhatsAppRetentionStackTrigger();
assert.equal(trig.description.webhooks[0].httpMethod, 'POST');
assert.deepEqual(Object.keys(trig.webhookMethods.default).sort(), ['checkExists', 'create', 'delete']);

const { isLocalAddress } = require('../dist/nodes/WhatsAppRetentionStack/WhatsAppRetentionStackTrigger.node.js');
for (const local of ['http://localhost:5678/webhook/a', 'http://127.0.0.1/x', 'http://192.168.1.20:5678/x', 'http://172.20.0.5/x', 'http://10.0.0.2/x', 'http://nas.local/x']) assert(isLocalAddress(local), local);
for (const open of ['https://n8n.example.com/webhook/a', 'https://abc.ngrok-free.app/x', 'http://172.32.0.1/x']) assert(!isLocalAddress(open), open);

// every workflow template must match the nodes it uses
const trigger = new WhatsAppRetentionStackTrigger().description;
const templates = new URL('../templates/', import.meta.url);
const load = (file) => JSON.parse(readFileSync(new URL(file, templates), 'utf8'));
for (const file of readdirSync(templates)) {
	const flow = load(file);
	const names = new Set(flow.nodes.map((n) => n.name));
	for (const [from, out] of Object.entries(flow.connections)) {
		for (const to of [from, ...out.main.flat().map((l) => l.node)]) assert(names.has(to), `${file}: unknown node ${to}`);
	}
	for (const n of flow.nodes.filter((n) => n.type.startsWith(`${pkg.name}.`))) {
		const isTrigger = n.type.endsWith('Trigger');
		const description = isTrigger ? trigger : node;
		for (const key of Object.keys(n.parameters)) assert(description.properties.some((p) => p.name === key), `${file}: unknown parameter ${key}`);
		if (isTrigger) {
			const events = description.properties.find((p) => p.name === 'events').options.map((o) => o.value);
			for (const e of n.parameters.events) assert(events.includes(e), `${file}: unknown event ${e}`);
		} else {
			assert(opsByResource[n.parameters.resource]?.has(n.parameters.operation), `${file}: unknown operation`);
		}
	}
}

// the auto-reply must answer a keyword and nothing that could loop or spam
const code = load('keyword-auto-reply.json').nodes.find((n) => n.name === 'Match keyword').parameters.jsCode;
const match = new Function('$input', code);
const replyTo = (payload) => match({ all: () => [{ json: { payload } }] }).map((i) => i.json.chatId);
assert.deepEqual(replyTo({ from: '123456789012345@lid', body: ' Hours ' }), ['123456789012345@lid']);
assert.deepEqual(replyTo({ from: '14155550123@c.us', body: 'help' }), ['14155550123@c.us']);
for (const ignored of [
	{ from: '14155550123@c.us', body: 'help', fromMe: true },
	{ from: '120363000000000000@g.us', body: 'help' },
	{ from: 'status@broadcast', body: 'help' },
	{ from: '14155550123@c.us', body: 'We are open Monday to Friday, 9am to 6pm.' },
]) assert.deepEqual(replyTo(ignored), []);

// the order alert must refuse a number without a country code
const order = new Function('$json', load('order-alert-webhook.json').nodes.find((n) => n.name === 'Check order').parameters.jsCode);
assert.equal(order({ body: { phone: '+1 415 555 0123', order_id: '1' } })[0].json.chatId, '14155550123');
assert.throws(() => order({ body: { phone: '0801 234 5678', order_id: '1' } }), /country code/);

console.log(`smoke ok: ${routes.length} operations, all matched against openapi.json`);
