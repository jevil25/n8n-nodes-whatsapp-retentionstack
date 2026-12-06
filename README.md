# n8n-nodes-whatsapp-retentionstack

n8n community nodes for the [WhatsApp Messaging API by Retention Stack](https://whatsapp-messaging.retentionstack.agency).
Send WhatsApp text, images, files, videos, locations and OTPs from any workflow, and trigger workflows on incoming messages.

No Meta approval queue. No WhatsApp Business account. 5 minutes from sign-in to first message.

## Credentials

1. Sign in at [whatsapp-messaging.retentionstack.agency/start](https://whatsapp-messaging.retentionstack.agency/start) and link your number. The free plan has 100 requests a month.
2. Copy a key from the console:
   - Session token (`ch_live_...`): one number. Leave every node's Session field as `default`.
   - Account key (`ak_live_...`): every number on your account. Enter the session name in each node's Session field.
3. In n8n, create a WhatsApp by Retention Stack API credential and paste the key.

Upgrading from 0.1.x: earlier versions used a RapidAPI key. Replace it with a session token or account key from the console; RapidAPI keys no longer work with this node.

## Linking a number

Link each number once, either in the [console](https://whatsapp-messaging.retentionstack.agency/app) or with the Session resource (Get QR Code or Request Pairing Code), then wait for Get to report `WORKING`.

If Get reports `PASSKEY_REQUIRED`, WhatsApp wants a passkey. The challenge can only be signed in a browser on web.whatsapp.com with the WhatsApp extension, so the easiest path is to finish linking in the console. To do it from a workflow instead:

1. **Get Passkey Challenge**, and pass the result unchanged to your browser signing step.
2. **Submit Passkey** with the signed `credential.toJSON()` object.
3. If Get then reports `PASSKEY_CONFIRMATION_REQUIRED`: **Get Passkey Confirmation Code**, check it matches the code on the phone, then **Confirm Passkey**.

## Nodes

**WhatsApp by Retention Stack** (action)

| Resource | Operations |
|---|---|
| Message | Send Text, Image, File, Video, Voice, Location, Contact, Poll · Reply · React · Star · Mark as Seen · Start/Stop Typing · Get Many |
| Session | Get, Get Many, Get Me, Start, Stop, Logout, Delete · Get QR Code (base64 or PNG binary) · Request Pairing Code · Set/Get Presence · Chat Presence |
| Group | Create, Get, Get Many, Count, Join, Leave, Delete, Refresh · Subject, Description, Picture · Participants add/remove, Promote/Demote admins · Admin-only settings · Invite code get/revoke |
| Channel | Create, Get, Get Many, Delete, Get Preview Messages |
| Contact | Check Exists |

Media can be sent from a public URL or as base64 data. Participant and contact lists take comma-separated phone numbers.

**WhatsApp by Retention Stack Trigger**

Fires on `message`, `message.any`, `message.ack`, `message.reaction`, `message.edited`, `message.revoked`, `group.join`, `group.leave`, `session.status`. The webhook is registered on activation and removed on deactivation.

## Node to API mapping

Dropdown labels follow n8n conventions (for example "Get Many"). The action text shown in the node picker is the name used in the [API docs](https://whatsapp-messaging.retentionstack.agency/docs), and each operation's tooltip shows the endpoint.

<!-- api-map:start -->
| Resource | Operation | API docs name | Endpoint |
|---|---|---|---|
| Message | Get Many | Get messages | `GET /v1/messages` |
| Message | Mark as Seen | Mark message as seen | `POST /v1/sendSeen` |
| Message | React | Set message reaction | `PUT /v1/reaction` |
| Message | Reply | Reply to message | `POST /v1/reply` |
| Message | Send Contact | Send contact vCard | `POST /v1/sendContactVcard` |
| Message | Send File | Send file | `POST /v1/sendFile` |
| Message | Send Image | Send image | `POST /v1/sendImage` |
| Message | Send Location | Send location | `POST /v1/sendLocation` |
| Message | Send Poll | Send poll | `POST /v1/sendPoll` |
| Message | Send Text | Send text message | `POST /v1/sendText` |
| Message | Send Video | Send video | `POST /v1/sendVideo` |
| Message | Send Voice | Send voice message | `POST /v1/sendVoice` |
| Message | Star | Star or unstar message | `PUT /v1/star` |
| Message | Start Typing | Start typing indicator | `POST /v1/startTyping` |
| Message | Stop Typing | Stop typing indicator | `POST /v1/stopTyping` |
| Session | Confirm Passkey | Confirm passkey code | `POST /v1/{session}/auth/passkey/confirm` |
| Session | Delete | Delete session | `DELETE /v1/sessions/{session}` |
| Session | Get | Get session | `GET /v1/sessions/{session}` |
| Session | Get Chat Presence | Get chat presence | `GET /v1/sessions/{session}/presence/{chatId}` |
| Session | Get Many | List sessions | `GET /v1/sessions` |
| Session | Get Me | Get session me | `GET /v1/sessions/{session}/me` |
| Session | Get Passkey Challenge | Get passkey challenge | `GET /v1/{session}/auth/passkey/challenge` |
| Session | Get Passkey Confirmation Code | Get passkey confirmation code | `GET /v1/{session}/auth/passkey/confirmation` |
| Session | Get Presence | Get all chats presence | `GET /v1/sessions/{session}/presence` |
| Session | Get QR Code | Get QR code | `GET /v1/{session}/auth/qr` |
| Session | Logout | Logout session | `POST /v1/sessions/logout` |
| Session | Request Pairing Code | Request pairing code | `POST /v1/{session}/auth/pairing-code` |
| Session | Set Presence | Set presence | `POST /v1/sessions/{session}/presence` |
| Session | Start | Start session | `POST /v1/sessions/start` |
| Session | Stop | Stop session | `POST /v1/sessions/stop` |
| Session | Submit Passkey | Submit passkey assertion | `POST /v1/{session}/auth/passkey` |
| Session | Subscribe Chat Presence | Subscribe to chat presence | `POST /v1/sessions/{session}/presence/{chatId}/subscribe` |
| Group | Add Participants | Add participants | `POST /v1/sessions/{session}/groups/{groupId}/participants/add` |
| Group | Count | Get groups count | `GET /v1/sessions/{session}/groups/count` |
| Group | Create | Create group | `POST /v1/sessions/{session}/groups` |
| Group | Delete | Delete group | `DELETE /v1/sessions/{session}/groups/{groupId}` |
| Group | Delete Picture | Delete group picture | `DELETE /v1/sessions/{session}/groups/{groupId}/picture` |
| Group | Demote From Admin | Demote from admin | `POST /v1/sessions/{session}/groups/{groupId}/admin/demote` |
| Group | Get | Get group | `GET /v1/sessions/{session}/groups/{groupId}` |
| Group | Get Info Admin Only | Get info admin-only setting | `GET /v1/sessions/{session}/groups/{groupId}/settings/security/info-admin-only` |
| Group | Get Invite Code | Get invite code | `GET /v1/sessions/{session}/groups/{groupId}/invite-code` |
| Group | Get Many | List groups (paginated, excludes participants) | `GET /v1/sessions/{session}/groups` |
| Group | Get Messages Admin Only | Get messages admin-only setting | `GET /v1/sessions/{session}/groups/{groupId}/settings/security/messages-admin-only` |
| Group | Get Participants | Get participants | `GET /v1/sessions/{session}/groups/{groupId}/participants` |
| Group | Get Picture | Get group picture | `GET /v1/sessions/{session}/groups/{groupId}/picture` |
| Group | Join | Join group | `POST /v1/sessions/{session}/groups/join` |
| Group | Leave | Leave group | `POST /v1/sessions/{session}/groups/{groupId}/leave` |
| Group | Promote to Admin | Promote to admin | `POST /v1/sessions/{session}/groups/{groupId}/admin/promote` |
| Group | Refresh | Refresh groups | `POST /v1/sessions/{session}/groups/refresh` |
| Group | Remove Participants | Remove participants | `POST /v1/sessions/{session}/groups/{groupId}/participants/remove` |
| Group | Revoke Invite Code | Revoke invite code | `POST /v1/sessions/{session}/groups/{groupId}/invite-code/revoke` |
| Group | Set Description | Set group description | `PUT /v1/sessions/{session}/groups/{groupId}/description` |
| Group | Set Info Admin Only | Set info admin-only | `PUT /v1/sessions/{session}/groups/{groupId}/settings/security/info-admin-only` |
| Group | Set Messages Admin Only | Set messages admin-only | `PUT /v1/sessions/{session}/groups/{groupId}/settings/security/messages-admin-only` |
| Group | Set Picture | Set group picture | `PUT /v1/sessions/{session}/groups/{groupId}/picture` |
| Group | Set Subject | Set group subject | `PUT /v1/sessions/{session}/groups/{groupId}/subject` |
| Channel | Create | Create channel | `POST /v1/sessions/{session}/channels` |
| Channel | Delete | Delete channel | `DELETE /v1/sessions/{session}/channels/{channelId}` |
| Channel | Get | Get channel | `GET /v1/sessions/{session}/channels/{channelId}` |
| Channel | Get Many | List channels | `GET /v1/sessions/{session}/channels` |
| Channel | Get Preview Messages | Get channel preview messages | `GET /v1/sessions/{session}/channels/{channelId}/messages/preview` |
| Contact | Check Exists | Check if phone number exists on WhatsApp | `GET /v1/contacts/check-exists` |
<!-- api-map:end -->

## Install

**Self-hosted n8n:** Settings → Community Nodes → Install → `n8n-nodes-whatsapp-retentionstack`.

**Docker / manual:**

```bash
cd ~/.n8n/nodes && npm install n8n-nodes-whatsapp-retentionstack
```

## Example: send an OTP

Message → Send Text
- Chat ID: `{{ $json.phone }}`
- Text: `Your login code is {{ $json.otp }}. Valid for 5 minutes.`

## Development

```bash
npm install
npm test        # builds to dist/ and runs the smoke check
npm run gen     # regenerate endpoints.ts and the README table from ../wp-rapidapi/openapi.json
npm link        # then in ~/.n8n/nodes: npm link n8n-nodes-whatsapp-retentionstack
```

## Links

- API docs: https://whatsapp-messaging.retentionstack.agency/docs
- Issues: https://github.com/jevil25/n8n-nodes-whatsapp-retentionstack/issues

MIT © Retention Stack

## Using the trigger on your own computer

The trigger gives WhatsApp's servers an address to send incoming messages to. `localhost` and other private addresses can't be reached from the internet, so activating the workflow fails with "WhatsApp cannot reach this n8n". Expose n8n through a tunnel (ngrok or Cloudflare Tunnel, for example), set the `WEBHOOK_URL` environment variable to the tunnel's public address, and activate the workflow again. Sending messages works on any machine.

## Workflow templates

Import these from **Workflows → Import from file**, then select your WhatsApp credential in each WhatsApp node:

- [Order alert from a webhook](templates/order-alert-webhook.json)
- [Form to WhatsApp message, through the Google Sheet your form writes to](templates/google-sheets-row-to-whatsapp.json)
- [Keyword auto-reply](templates/keyword-auto-reply.json)
- [Send a WhatsApp OTP from a webhook](templates/whatsapp-otp-webhook.json)
- [Email alert when a WhatsApp session disconnects](templates/session-disconnect-email-alert.json)
