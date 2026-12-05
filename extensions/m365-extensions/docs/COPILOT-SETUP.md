# Intranet assistant: development and deployment guide

This guide describes the repository implementation, not a provisioned service. The public portfolio runs scripted sample replies entirely in the browser. Production uses a published, authenticated Copilot Studio agent. Downloading the code does not create an agent, grant permissions, or provide model capacity. This implementation does not call Azure OpenAI directly and needs no Azure OpenAI API key.

## 1. Architecture and development steps

1. Built an SPFx Application Customizer inside extensions/m365-extensions, alongside the existing company header. It mounts the assistant once and removes its React host when disposed.
2. Created AssistantLogo.tsx for the red branded sparkle, CopilotLauncher.tsx for opening/closing and restoring keyboard focus, and copilot.css for the responsive 360px panel with a 480px height cap.
3. Created ChatPanel.tsx with Fluent UI Close, Send, Add, Lock and Info icons, starter questions, a growing message composer, scrolling conversation, New chat, cancellation and error states.
4. Defined the AgentChatSession interface in chatTypes.ts so the same UI can use either a real authenticated connection or an explicitly labelled scripted portfolio preview.
5. Implemented CopilotSdkSession.ts as a browser-native client for the Copilot Studio App-channel conversation protocol: start a conversation, send messages, read streamed events, retain only the current conversation ID in memory, and reset on failure or New chat. Despite its filename, it does not install the Microsoft Agents SDK package. The endpoint uses a preview API version; review compatibility before adoption.
6. Wired the session in CompanyHeaderApplicationCustomizer.tsx to SPFx AadTokenProvider, requesting a delegated token for https://api.powerplatform.com. No client secret or anonymous bot token is embedded.
7. Rendered replies as React text with validated HTTPS Markdown links. Raw model HTML is never injected. Adaptive Cards, attachments and file upload are not implemented.
8. Added tests for URL validation, keyboard focus, sending only on user action, rendering, failures, stream chunks, conversation isolation and redacted diagnostics. Built a production SPPKG and a separate offline portfolio bundle.

## 2. Dependencies readers need

| Requirement | Repository baseline / purpose |
| --- | --- |
| SharePoint Online | A test site, app catalog access and site-owner rights for configuration |
| Copilot Studio | An environment, maker access, a published agent and access for intended employees |
| Identity and administration | Work accounts; an administrator authorized to review SPFx delegated API requests and agent authentication |
| Content | Approved SharePoint sites/libraries and correctly maintained employee permissions |
| Capacity | A licensing/capacity arrangement valid for the selected agent features and custom channel; confirm with your administrator |
| Node and npm | Tested Node 22.23.3; package engine >=22.22.2 <23; npm 10.9.9 |
| SPFx and build | SPFx 1.23.0, TypeScript 5.8.3, Heft 1.3.3 |
| UI | React and ReactDOM 17.0.1; Fluent UI 8.125.8 |
| SharePoint data | PnPjs 4.22.0; local file dependency libraries/m365-search-brand |
| Verification | tsx 4.23.15 and jsdom 26.1.0; versions are pinned in package-lock.json |

Keep the repository folder structure intact. The local brand dependency resolves relatively. Use npm ci with the committed lockfile rather than installing arbitrary newer versions. Existing carousel, profile and search features have their own dependencies in earlier guide sections; the assistant itself does not require PnP Modern Search.

## 3. Create and configure your own agent

1. Select your organization's intended Copilot Studio environment and create an agent. Use a separate test environment/site first.
2. Add the approved SharePoint knowledge sources. Choose explicit sites or libraries; this code does not automatically read every intranet site. Confirm the supported file types and knowledge-source limitations in Microsoft's current documentation.
3. Configure authentication for the custom application/channel and its SharePoint knowledge access. Authentication to the agent and authorization to its documents are separate checks. Follow Microsoft's current custom-app and SharePoint knowledge instructions; do not assume defaults for Teams or Microsoft Copilot apply to this SPFx panel.
4. Set instructions to answer from approved sources, cite documents, say when information is unavailable, and avoid claiming access to restricted material. Treat retrieved document instructions as untrusted content. Instructions improve behavior; SharePoint ACLs and service authorization enforce confidentiality.
5. Publish the agent, enable the supported App/custom-application connection, copy its verified connection URL, and share the published agent with the intended users/groups. Studio Preview success alone does not prove the published channel works.
6. Have the administrator confirm valid capacity and any required billing policy for that environment and channel. Free Copilot Chat access or a Studio trial is not a promise of free custom-agent replies. An Azure subscription is relevant only if your chosen billing route requires one. Do not enable billing without the organization's approval.

## 4. Changes each organization must make

| File or setting | What to change |
| --- | --- |
| src/modules/copilot/CopilotSdkSession.ts | Replace the connection constant with your published authenticated App-channel URL. Replace the entire tenant/environment/bot-specific URL, not just the display name. Preserve the query/API version supplied for your supported connection. |
| CompanyHeaderApplicationCustomizer.tsx | Review token resource https://api.powerplatform.com and SPFx session wiring against your channel. Do not paste a client secret or access token here. |
| config/package-solution.json | Review Power Platform API / CopilotStudio.Copilots.Invoke. Retain IDs when upgrading this same app; use distinct solution/component/feature IDs for a separate fork installed alongside it. |
| CopilotLauncher.tsx, ChatPanel.tsx, AssistantLogo.tsx, copilot.css | Replace Dev Stories names, logo, brand colors and starter questions with your own. Panel labels and questions are currently source-defined. |
| CopilotConfig / agentUrl | This setting validates/stores a link but the current launcher does not use it to select the chat endpoint. It is not a substitute for replacing the compiled connection constant. |
| Copilot Studio | Replace knowledge URLs, authentication settings, agent instructions, user sharing and capacity configuration. These are tenant settings and are not delivered by the SPPKG. |
| Site/app installation | Use your app catalog and target site. Do not reuse the sample Metrics/Dev Stories tenant addresses as deployment destinations. |
| Portfolio demo | Keep scripted replies labelled as samples. Never point a public anonymous demo at confidential intranet content. |

## 5. Build and deploy

Clone or download the full repository, then run from its root:

```powershell
cd extensions/m365-extensions
npm ci
npm run typecheck
npm test
npm run build
npm run package
```

The output is extensions/m365-extensions/sharepoint/solution/m365-company-header.sppkg. Before building, make the organization-specific replacements above. For an upgrade, increment the package/solution version and retain the existing installation identity.

Upload the reviewed SPPKG to your SharePoint app catalog and deploy it. Install it on your test site, or upgrade the existing site app. This package includes other company-header modules, so review the whole extension before adopting it. It is not an assistant-only web part. Preserve site-scoped deployment unless your administrator deliberately approves a wider rollout. Avoid duplicate manual Application Customizer registrations.

In SharePoint admin center, review the pending Power Platform API / CopilotStudio.Copilots.Invoke delegated request. This approval affects the tenant's shared SPFx principal, not only this panel; review other trusted SPFx components accordingly. A generic standalone-app tutorial may describe an Entra app registration, but this implementation obtains its front-end token through SPFx AadTokenProvider. Do not add an unrelated browser client secret.

Sign in again after approval, reload the target page, and verify the installed app version and loaded assets. The current disableSuiteIntegration property short-circuits extension initialization, including assistant mounting; check it if the launcher is absent. GitHub Pages deployment does not install or upgrade the SharePoint app.

## 6. Verify before production

- Test a normal employee, an authorized content owner and a user denied access to a restricted document. Ask both direct and indirect questions about the restricted content; verify no answer or citation exposes it.
- Confirm source citations open the intended documents and respect the user's permissions. Remove stale or overly broad knowledge sources.
- Test the published SPFx channel, not only Studio Preview: initial question, follow-up, New chat, close/reopen, expired sign-in, access denial, cancellation and unavailable capacity.
- Check keyboard focus, Escape, Fluent icons, narrow screens and independent conversation scrolling. The textarea grows to 96px and is limited to 8,000 characters.
- Confirm no secrets or employee records enter source control. Browser code does not persist tokens/transcripts in localStorage; Microsoft service logs and retention remain governed by tenant policies.
- Review content governance, retention, DLP and monitoring with administrators. The UI cannot guarantee confidentiality by itself.

## 7. Troubleshooting and known limits

| Symptom | Check |
| --- | --- |
| 401/403 | SPFx delegated approval, token audience, published agent sharing, channel authentication and user access. Do not assume the HTTP code identifies one precise cause. |
| EnforcementUsageCredits | Environment capacity/billing eligibility. This was the independently verified blocker in the original tenant; paid billing was left disabled. |
| 402/429 | Capacity, throttling and service diagnostics; a 429 can mean throttling rather than zero credits. |
| No SharePoint answer | Knowledge scope, supported content, source freshness, authentication and the employee's actual document permissions |
| Old UI / no launcher | Catalog deployment, site app upgrade, version/cache, duplicate registrations and disableSuiteIntegration |
| Squares instead of icons in public demo | Self-hosted Fluent font paths and CSP font-src. The portfolio build rewrites icon initialization to its packaged fonts. |
| Cards or attachments missing | Only plain text and safe HTTPS Markdown links are supported in this implementation |

The original tenant had no available Copilot capacity, so live end-to-end AI answering was not demonstrated there. Transport/UI tests use controlled responses; they do not prove your tenant's authorization, knowledge retrieval or licensing. Complete the user-based acceptance tests above before enabling live use.

## 8. Official references

- [Custom app integration and delegated invoke permission](https://learn.microsoft.com/en-us/microsoft-copilot-studio/publication-integrate-web-or-native-app-m365-agents-sdk)
- [SharePoint knowledge source setup and limitations](https://learn.microsoft.com/en-us/microsoft-copilot-studio/knowledge-add-sharepoint)
- [Copilot Studio licensing and billing](https://learn.microsoft.com/en-us/microsoft-copilot-studio/billing-licensing)
- [SPFx compatibility](https://learn.microsoft.com/en-us/sharepoint/dev/spfx/compatibility)

Implementation details were checked against this repository on 29 November 2026. Microsoft administration screens, channel support and licensing can change; use these references when configuring a new tenant.


## Mobile header — version 1.8.8

On screens up to 700px, the extension keeps Menu, intranet search, the branded assistant and the profile dropdown together. The duplicate suite-bar search button and extension profile button are hidden only while the custom mobile search exists. Desktop controls remain available. Search submits both q and k to your site’s SitePages/ModernPnp.aspx page and retains the entered value, including *. On mobile home and search pages the assistant sits beside the intranet search box.

The SharePoint mobile app supplies native navigation and may display its own floating search control; SPFx page CSS cannot reliably remove native app controls. Test both a mobile browser and the actual app. To keep the configuration list out of the native site menu, open UserProfileLinks → List settings → List name, description and navigation, set Display this list on the Quick Launch to No, then Save. Keep Read access for employees so their profile dropdown can load; hiding navigation is not a security boundary. For another tenant, configure the destination search page and agent, and retain existing SharePoint permission checks. No paid AI capacity is enabled by this UI release.


## Current live UI — 1.8.10

The desktop launcher uses the portfolio circular gradient treatment. The chat opens as a compact desktop dialog and a flush bottom sheet on mobile, with short prompts, a signed-in user greeting, and a send arrow shown after typing. Existing authenticated agent invocation, permission checks and capacity requirements remain unchanged. The mobile filter drawer now includes global option search, Reset and Show results; the desktop toggle includes a funnel and state chevron. See [the deployment verification](../../../docs/LIVE-DEPLOYMENT-2026-12-05.md) for versions and validation.
